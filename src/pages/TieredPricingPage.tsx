import React, { useState, useMemo } from 'react';
import {
  Table, Button, Tag, Modal, Form, Input, InputNumber, Switch, Space,
  message, Row, Col, Card, Slider, Progress, Alert, Divider, Typography,
  Select, Popconfirm, List, Empty
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CalculatorOutlined,
  ThunderboltOutlined, RocketOutlined, ExclamationCircleOutlined,
  CheckCircleFilled, CloseCircleFilled, ReloadOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import type { PricingTier, TierValidationError } from '../types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const errorLabelMap: Record<TierValidationError['type'], { title: string; icon: React.ReactNode; type: 'error' | 'warning' }> = {
  notStartFromOne: { title: '首档必须从第 1 次开始', icon: <CloseCircleFilled />, type: 'error' },
  overlap: { title: '档位区间存在重叠或区间无效（最大值小于最小值）', icon: <CloseCircleFilled />, type: 'error' },
  gap: { title: '档位区间存在断档（不连续）', icon: <CloseCircleFilled />, type: 'error' },
  priceIncrease: { title: '价格随档位递增（应当越用越便宜）', icon: <CloseCircleFilled />, type: 'error' },
  unlimitedNotLast: { title: '不限次档位必须且只能有 1 个，并放在最后', icon: <CloseCircleFilled />, type: 'error' }
};

const TieredPricingPage: React.FC = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [form] = Form.useForm();
  const [submitErrors, setSubmitErrors] = useState<TierValidationError[]>([]);

  const [simulateTimes, setSimulateTimes] = useState<number>(10);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');

  const pricingTiers = useAppStore((s) => s.pricingTiers);
  const owners = useAppStore((s) => s.owners);
  const bills = useAppStore((s) => s.bills);
  const addPricingTier = useAppStore((s) => s.addPricingTier);
  const updatePricingTier = useAppStore((s) => s.updatePricingTier);
  const deletePricingTier = useAppStore((s) => s.deletePricingTier);
  const calculateTieredPrice = useAppStore((s) => s.calculateTieredPrice);
  const getNextTierInfo = useAppStore((s) => s.getNextTierInfo);
  const getMonthlySwapCount = useAppStore((s) => s.getMonthlySwapCount);
  const validatePricingTiers = useAppStore((s) => s.validatePricingTiers);
  const regenerateAllBills = useAppStore((s) => s.regenerateAllBills);

  const sortedTiers = useMemo(() => [...pricingTiers].sort((a, b) => a.minTimes - b.minTimes), [pricingTiers]);

  const realtimeValidation = useMemo(() => validatePricingTiers(sortedTiers), [sortedTiers, validatePricingTiers]);

  const simulation = useMemo(() => calculateTieredPrice(simulateTimes), [simulateTimes, calculateTieredPrice]);

  const currentMonth = dayjs().format('YYYY-MM');
  const totalBills = bills.length;
  const paidAmount = bills.filter((b) => b.status === 'paid').reduce((s, b) => s + b.totalAmount, 0);
  const pendingAmount = bills.filter((b) => b.status === 'pending').reduce((s, b) => s + b.totalAmount, 0);

  const selectedOwner = owners.find((o) => o.id === selectedOwnerId);
  const ownerSwapCount = selectedOwner ? getMonthlySwapCount(selectedOwner.id, currentMonth) : 0;
  const ownerTierInfo = selectedOwner ? getNextTierInfo(ownerSwapCount) : null;

  const handleAdd = () => {
    setEditingTier(null);
    setSubmitErrors([]);
    form.resetFields();
    form.setFieldsValue({ isUnlimited: false, minTimes: 1, unitPrice: 80 });
    setModalVisible(true);
  };

  const handleEdit = (tier: PricingTier) => {
    setEditingTier(tier);
    setSubmitErrors([]);
    form.setFieldsValue({
      ...tier,
      isUnlimited: tier.isUnlimited || false
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: Omit<PricingTier, 'id'> = {
        tierName: values.tierName,
        minTimes: values.minTimes,
        maxTimes: values.isUnlimited ? null : values.maxTimes,
        unitPrice: values.unitPrice,
        isUnlimited: values.isUnlimited
      };
      let result: { ok: boolean; errors: TierValidationError[] };
      if (editingTier) {
        result = updatePricingTier(editingTier.id, data) as any;
      } else {
        result = addPricingTier(data) as any;
      }
      if (result && result.ok === false) {
        setSubmitErrors(result.errors);
        message.error(`档位配置校验未通过，共 ${result.errors.length} 项问题，请检查。`);
        return;
      }
      if (editingTier) message.success('档位更新成功，所有账单已按新规则重算');
      else message.success('档位添加成功，所有账单已按新规则重算');
      setModalVisible(false);
      setSubmitErrors([]);
    } catch (err) {
      // validation error
    }
  };

  const columns = [
    { title: '档位名称', dataIndex: 'tierName', key: 'tierName', render: (v: string) => <Text strong>{v}</Text> },
    {
      title: '次数范围',
      key: 'range',
      width: 180,
      render: (_: unknown, r: PricingTier) => (
        <Tag color="blue">
          {r.minTimes} 次 ~ {r.maxTimes ? `${r.maxTimes} 次` : '不限'}
        </Tag>
      )
    },
    {
      title: '单价（元）',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 120,
      render: (v: number) => <Text strong style={{ color: '#cf1322', fontSize: 16 }}>¥{v.toFixed(2)}</Text>
    },
    {
      title: '档位覆盖数',
      key: 'capacity',
      width: 120,
      render: (_: unknown, r: PricingTier) => (
        r.maxTimes ? <span>{r.maxTimes - r.minTimes + 1} 个区间</span> : <Tag color="purple">不限次</Tag>
      )
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_: unknown, r: PricingTier) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(r)}>编辑</Button>
          <Popconfirm
            title="确定删除该档位？"
            description="删除后系统会自动按剩余档位重算所有账单。"
            onConfirm={() => {
              const result = deletePricingTier(r.id) as any;
              if (result && result.ok === false) {
                message.error(`删除后校验未通过：${result.errors.map((e) => errorLabelMap[e.type].title).join('；')}`);
              } else {
                message.success('删除成功，所有账单已按新档位重算');
              }
            }}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size="small"><Statistic label="当前档位" value={sortedTiers.length} suffix="档" /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small"><Statistic label="账单数量" value={totalBills} suffix="份" /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Row gutter={8}>
              <Col span={12}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 14, fontWeight: 600, color: '#52c41a' }}>¥{paidAmount.toFixed(0)}</div><div style={{ fontSize: 12, color: '#999' }}>已收款</div></div></Col>
              <Col span={12}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 14, fontWeight: 600, color: '#fa8c16' }}>¥{pendingAmount.toFixed(0)}</div><div style={{ fontSize: 12, color: '#999' }}>待收款</div></div></Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {sortedTiers.length > 0 && (
        <Card size="small" style={{ marginBottom: 16 }}>
          <Row justify="space-between" align="middle" style={{ marginBottom: 12 }}>
            <Col>
              <Space>
                <Text strong>档位配置全局校验</Text>
                {realtimeValidation.length === 0 ? (
                  <Tag color="success" icon={<CheckCircleFilled />}>全部校验通过</Tag>
                ) : (
                  <Tag color="error" icon={<CloseCircleFilled />}>{realtimeValidation.length} 项问题</Tag>
                )}
              </Space>
            </Col>
            <Col>
              <Space>
                <Button size="small" icon={<ReloadOutlined />} onClick={() => { regenerateAllBills(); message.success('账单已按当前档位重算'); }}>立即重算账单</Button>
              </Space>
            </Col>
          </Row>
          {realtimeValidation.length > 0 ? (
            <List
              size="small"
              dataSource={realtimeValidation}
              renderItem={(e) => {
                const meta = errorLabelMap[e.type];
                const ids = e.ids || [];
                const badNames = ids
                  .map((id) => sortedTiers.find((t) => t.id === id)?.tierName)
                  .filter(Boolean)
                  .map((n) => `「${n}」`)
                  .join('、');
                const descParts: string[] = [];
                if (badNames) descParts.push(`涉及档位：${badNames}`);
                if (e.message) descParts.push(e.message);
                const description = descParts.length > 0 ? descParts.join('。') : '请调整档位配置';
                return (
                  <List.Item>
                    <Alert
                      type={meta.type}
                      showIcon
                      icon={meta.icon}
                      message={meta.title}
                      description={description}
                    />
                  </List.Item>
                );
              }}
            />
          ) : (
            <Empty description={false} style={{ height: 20, padding: 0 }} image={null} />
          )}
        </Card>
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={<Space><ThunderboltOutlined style={{ color: '#faad14' }} />阶梯档位维护</Space>}
            extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增档位</Button>}
          >
            {sortedTiers.length === 0 ? (
              <Alert type="warning" message="暂无计费档位，请添加档位" showIcon />
            ) : (
              <>
                <Table
                  columns={columns}
                  dataSource={sortedTiers}
                  rowKey="id"
                  pagination={false}
                  size="middle"
                />
                <Divider />
                <div>
                  <Title level={5} style={{ marginTop: 0 }}>档位价格曲线</Title>
                  <Row gutter={[8, 8]}>
                    {sortedTiers.map((tier, idx) => (
                      <Col key={tier.id} xs={24} sm={12}>
                        <div
                          style={{
                            padding: '12px 16px',
                            borderRadius: 6,
                            border: '1px solid #e8e8e8',
                            background: `linear-gradient(90deg, hsl(${210 - idx * 30}, 80%, ${96 - idx * 4}%) 0%, #fff 100%)`
                          }}
                        >
                          <Space direction="vertical" size={0} style={{ width: '100%' }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>{tier.tierName}</Text>
                            <Space>
                              <Text strong style={{ fontSize: 22, color: '#cf1322' }}>¥{tier.unitPrice}</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>/次</Text>
                              {idx > 0 && (
                                <Tag color="green">
                                  ↓{(((sortedTiers[0].unitPrice - tier.unitPrice) / sortedTiers[0].unitPrice) * 100).toFixed(0)}%
                                </Tag>
                              )}
                            </Space>
                          </Space>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </div>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={<Space><CalculatorOutlined style={{ color: '#1677ff' }} />用量逐档计价模拟</Space>}
          >
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text type="secondary">假设当月换电次数</Text>
                <Tag color="blue" style={{ fontSize: 14, padding: '4px 12px' }}>{simulateTimes} 次</Tag>
              </div>
              <Slider
                min={0}
                max={50}
                value={simulateTimes}
                onChange={(v) => setSimulateTimes(v as number)}
                marks={{ 0: '0', 5: '5', 10: '10', 15: '15', 20: '20', 30: '30', 40: '40', 50: '50' }}
              />
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ marginBottom: 16 }}>
              <Text type="secondary">分档计算明细：</Text>
              <Table
                size="small"
                pagination={false}
                dataSource={simulation.tiers}
                rowKey="tierName"
                columns={[
                  { title: '档位', dataIndex: 'tierName', key: 'tierName', render: (v) => <Text>{v}</Text> },
                  { title: '次数', dataIndex: 'times', key: 'times', width: 80, render: (v) => <Text strong>{v}次</Text> },
                  { title: '单价', dataIndex: 'unitPrice', key: 'unitPrice', width: 80, render: (v) => `¥${v}` },
                  { title: '小计', dataIndex: 'subtotal', key: 'subtotal', width: 100, render: (v) => <Text strong style={{ color: '#cf1322' }}>¥{v.toFixed(2)}</Text> }
                ]}
              />
            </div>

            <Card size="small" style={{ background: '#fff7e6', border: '1px solid #ffd591', textAlign: 'center' }}>
              <Text type="secondary">合计金额</Text>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#cf1322', marginTop: 4 }}>
                ¥{simulation.total.toFixed(2)}
              </div>
              {simulateTimes > 0 && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  平均单价：¥{(simulation.total / simulateTimes).toFixed(2)}/次
                </Text>
              )}
            </Card>

            {simulateTimes > 0 && (() => {
              const info = getNextTierInfo(simulateTimes);
              if (info?.nextTier) {
                return (
                  <Alert
                    style={{ marginTop: 16 }}
                    type="info"
                    showIcon
                    icon={<RocketOutlined />}
                    message={
                      <Space>
                        <span>再换 <Tag color="blue">{info.remainingToNext}</Tag> 次即可升级至</span>
                        <Tag color="purple">{info.nextTier.tierName}</Tag>
                        <span>，单价降至 <Text strong style={{ color: '#cf1322' }}>¥{info.nextTier.unitPrice}</Text>/次</span>
                      </Space>
                    }
                  />
                );
              }
              return null;
            })()}
          </Card>

          <Card
            style={{ marginTop: 16 }}
            title={<Space><ExclamationCircleOutlined style={{ color: '#faad14' }} />车主档位临界提示</Space>}
          >
            <Form.Item label="查看车主" style={{ marginBottom: 16 }}>
              <Select
                allowClear
                style={{ width: '100%' }}
                placeholder="选择车主查看其当月档位情况"
                options={owners.map((o) => ({ value: o.id, label: `${o.name}（${o.carPlate}）` }))}
                value={selectedOwnerId || undefined}
                onChange={(v) => setSelectedOwnerId(v || '')}
              />
            </Form.Item>

            {selectedOwner && (
              <div>
                <Row gutter={[8, 8]}>
                  <Col xs={12}>
                    <div style={{ textAlign: 'center', padding: 12, background: '#f5f5f5', borderRadius: 6 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>本月换电</Text>
                      <div style={{ fontSize: 24, fontWeight: 700, color: '#1677ff' }}>{ownerSwapCount}</div>
                      <Text type="secondary" style={{ fontSize: 12 }}>次</Text>
                    </div>
                  </Col>
                  <Col xs={12}>
                    <div style={{ textAlign: 'center', padding: 12, background: '#f5f5f5', borderRadius: 6 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>当前档位</Text>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#52c41a', marginTop: 8 }}>
                        {ownerTierInfo?.currentTier?.tierName || '无数据'}
                      </div>
                    </div>
                  </Col>
                </Row>

                {ownerTierInfo?.nextTier && (
                  <div style={{ marginTop: 16 }}>
                    <div className="tier-progress">
                      <div className="tier-label">
                        <span>距离下一档位</span>
                        <span>还差 <Tag color="orange">{ownerTierInfo.remainingToNext}</Tag> 次</span>
                      </div>
                      <Progress
                        percent={
                          ownerTierInfo.currentTier?.maxTimes
                            ? ((ownerSwapCount / ownerTierInfo.currentTier.maxTimes) * 100)
                            : 100
                        }
                        strokeColor="#faad14"
                        size="small"
                      />
                    </div>
                    <Alert
                      type="warning"
                      showIcon
                      message={
                        <Text>
                          再换 <Text strong style={{ color: '#faad14' }}>{ownerTierInfo.remainingToNext}</Text> 次可享受
                          <Text strong style={{ color: '#cf1322' }}> ¥{ownerTierInfo.nextTier.unitPrice} </Text>/次优惠价
                        </Text>
                      }
                    />
                  </div>
                )}
              </div>
            )}

            {!selectedOwner && (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>
                <ExclamationCircleOutlined style={{ fontSize: 32, opacity: 0.3, marginBottom: 8 }} />
                <div>请选择一位车主查看档位临界状态</div>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Modal
        title={editingTier ? '编辑计费档位' : '新增计费档位'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => { setModalVisible(false); setSubmitErrors([]); }}
        width={560}
        destroyOnClose
      >
        <Alert
          type="info"
          showIcon
          message="档位配置会自动校验"
          description="保存时会检查区间连续性、价格单调性等，如不通过不会入库；保存成功后所有账单将自动按新规则重算。"
          style={{ marginBottom: 16 }}
        />
        {submitErrors.length > 0 && (
          <Alert
            type="error"
            showIcon
            message={`校验未通过（${submitErrors.length} 项）`}
            description={
              <ul style={{ margin: '8px 0 0 16px', padding: 0 }}>
                {submitErrors.map((e, idx) => {
                  const meta = errorLabelMap[e.type];
                  const ids = e.ids || [];
                  const badNames = ids
                    .map((id) => {
                      const found = sortedTiers.find((t) => t.id === id)?.tierName;
                      if (found) return found;
                      if (editingTier && editingTier.id === id) return editingTier.tierName;
                      return '新增/编辑档位';
                    })
                    .filter(Boolean)
                    .map((n) => `「${n}」`)
                    .join('、');
                  const lineParts: string[] = [meta.title];
                  if (badNames) lineParts.push(`涉及档位：${badNames}`);
                  if (e.message) lineParts.push(e.message);
                  return <li key={idx} style={{ marginBottom: idx < submitErrors.length - 1 ? 6 : 0 }}>{lineParts.join('，')}</li>;
                })}
              </ul>
            }
            style={{ marginBottom: 16 }}
          />
        )}
        <Form form={form} layout="vertical">
          <Form.Item name="tierName" label="档位名称" rules={[{ required: true, message: '请输入档位名称' }]}>
            <Input placeholder="如：第一档（1-5次）" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="minTimes" label="起始次数（含）" rules={[{ required: true, message: '请输入' }]}>
                <InputNumber min={1} style={{ width: '100%' }} placeholder="最小次数" addonAfter="次" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item noStyle shouldUpdate={(p, c) => p.isUnlimited !== c.isUnlimited}>
                {({ getFieldValue }) =>
                  !getFieldValue('isUnlimited') ? (
                    <Form.Item name="maxTimes" label="结束次数（含）" rules={[{ required: true, message: '请输入' }]}>
                      <InputNumber min={1} style={{ width: '100%' }} placeholder="最大次数" addonAfter="次" />
                    </Form.Item>
                  ) : (
                    <Form.Item label="结束次数">
                      <Input value="不限次（超出的次数全部按此价）" disabled />
                    </Form.Item>
                  )
                }
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="isUnlimited" label="不限次档位" valuePropName="checked" extra="建议最后一档设为不限次，防止溢出无法计费">
            <Switch />
          </Form.Item>
          <Form.Item name="unitPrice" label="单价（元）" rules={[{ required: true, message: '请输入单价' }]} extra="业务规则：次数越多单价越便宜">
            <InputNumber min={0} step={0.5} style={{ width: '100%' }} placeholder="单次换电价格" prefix="¥" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

const Statistic = ({ label, value, suffix, valueStyle }: { label: string; value: number | string; suffix?: string; valueStyle?: React.CSSProperties }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: '#1677ff', ...valueStyle }}>{value}{suffix && <span style={{ fontSize: 12, color: '#999', fontWeight: 400, marginLeft: 4 }}>{suffix}</span>}</div>
    <div style={{ fontSize: 12, color: '#999' }}>{label}</div>
  </div>
);

export default TieredPricingPage;
