import React, { useState, useMemo } from 'react';
import {
  Table, Button, Tag, Modal, Form, Input, InputNumber, Switch, Space,
  message, Row, Col, Card, Slider, Progress, Alert, Divider, Typography,
  Select, Popconfirm
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CalculatorOutlined,
  ThunderboltOutlined, RocketOutlined, ExclamationCircleOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import type { PricingTier } from '../types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const TieredPricingPage: React.FC = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [form] = Form.useForm();

  const [simulateTimes, setSimulateTimes] = useState<number>(10);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>('');

  const pricingTiers = useAppStore((s) => s.pricingTiers);
  const owners = useAppStore((s) => s.owners);
  const swapRecords = useAppStore((s) => s.swapRecords);
  const addPricingTier = useAppStore((s) => s.addPricingTier);
  const updatePricingTier = useAppStore((s) => s.updatePricingTier);
  const deletePricingTier = useAppStore((s) => s.deletePricingTier);
  const calculateTieredPrice = useAppStore((s) => s.calculateTieredPrice);
  const getNextTierInfo = useAppStore((s) => s.getNextTierInfo);
  const getMonthlySwapCount = useAppStore((s) => s.getMonthlySwapCount);

  const sortedTiers = [...pricingTiers].sort((a, b) => a.minTimes - b.minTimes);

  const simulation = useMemo(() => calculateTieredPrice(simulateTimes), [simulateTimes, calculateTieredPrice]);

  const currentMonth = dayjs().format('YYYY-MM');

  const selectedOwner = owners.find((o) => o.id === selectedOwnerId);
  const ownerSwapCount = selectedOwner ? getMonthlySwapCount(selectedOwner.id, currentMonth) : 0;
  const ownerTierInfo = selectedOwner ? getNextTierInfo(ownerSwapCount) : null;

  const handleAdd = () => {
    setEditingTier(null);
    form.resetFields();
    form.setFieldsValue({ isUnlimited: false });
    setModalVisible(true);
  };

  const handleEdit = (tier: PricingTier) => {
    setEditingTier(tier);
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
      if (editingTier) {
        updatePricingTier(editingTier.id, data);
        message.success('档位更新成功');
      } else {
        addPricingTier(data);
        message.success('档位添加成功');
      }
      setModalVisible(false);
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
          <Popconfirm title="确定删除该档位？" onConfirm={() => { deletePricingTier(r.id); message.success('删除成功'); }}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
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
        onCancel={() => setModalVisible(false)}
        width={480}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="tierName" label="档位名称" rules={[{ required: true, message: '请输入档位名称' }]}>
            <Input placeholder="如：第一档（1-5次）" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="minTimes" label="起始次数（含）" rules={[{ required: true, message: '请输入' }]}>
                <InputNumber min={1} style={{ width: '100%' }} placeholder="最小次数" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item noStyle shouldUpdate={(p, c) => p.isUnlimited !== c.isUnlimited}>
                {({ getFieldValue }) =>
                  !getFieldValue('isUnlimited') ? (
                    <Form.Item name="maxTimes" label="结束次数（含）" rules={[{ required: true, message: '请输入' }]}>
                      <InputNumber min={1} style={{ width: '100%' }} placeholder="最大次数" />
                    </Form.Item>
                  ) : (
                    <Form.Item label="结束次数">
                      <Input value="不限次" disabled />
                    </Form.Item>
                  )
                }
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="isUnlimited" label="不限次档位" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="unitPrice" label="单价（元）" rules={[{ required: true, message: '请输入单价' }]}>
            <InputNumber min={0} step={0.5} style={{ width: '100%' }} placeholder="单次换电价格" prefix="¥" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TieredPricingPage;
