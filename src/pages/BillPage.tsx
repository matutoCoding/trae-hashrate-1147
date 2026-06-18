import React, { useState, useMemo } from 'react';
import {
  Table, Button, Tag, Modal, Form, Select, Space, message, Card, Row, Col,
  Descriptions, Divider, Typography, Statistic, List, Empty, Alert
} from 'antd';
import {
  FileTextOutlined, EyeOutlined, PayCircleOutlined, ReloadOutlined,
  DollarOutlined, CheckCircleOutlined, ClockCircleOutlined, EnvironmentOutlined,
  SwapOutlined, CalendarOutlined, DatabaseOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import type { Bill, SwapRecord } from '../types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const BillPage: React.FC = () => {
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [ownerFilter, setOwnerFilter] = useState<string>('');
  const [regenerateModalVisible, setRegenerateModalVisible] = useState(false);
  const [form] = Form.useForm();

  const bills = useAppStore((s) => s.bills);
  const owners = useAppStore((s) => s.owners);
  const stations = useAppStore((s) => s.stations);
  const swapRecords = useAppStore((s) => s.swapRecords);
  const payBill = useAppStore((s) => s.payBill);
  const generateBill = useAppStore((s) => s.generateBill);
  const regenerateAllBills = useAppStore((s) => s.regenerateAllBills);
  const getSwapRecordsByOwnerAndMonth = useAppStore((s) => s.getSwapRecordsByOwnerAndMonth);

  const monthKeys = useMemo(() => {
    const keys = [...new Set(swapRecords.map((r) => r.monthKey))].sort().reverse();
    return keys;
  }, [swapRecords]);

  const filteredBills = bills.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchMonth = !monthFilter || b.monthKey === monthFilter;
    const matchOwner = !ownerFilter || b.ownerId === ownerFilter;
    return matchStatus && matchMonth && matchOwner;
  });

  const totalStats = useMemo(() => {
    const unpaid = bills.filter((b) => b.status === 'unpaid');
    const paid = bills.filter((b) => b.status === 'paid');
    const pending = bills.filter((b) => b.status === 'pending');
    return {
      total: bills.length,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((s, b) => s + b.totalAmount, 0),
      paidCount: paid.length,
      paidAmount: paid.reduce((s, b) => s + b.totalAmount, 0),
      totalTimes: bills.reduce((s, b) => s + b.totalTimes, 0)
    };
  }, [bills]);

  const handleViewDetail = (bill: Bill) => {
    setSelectedBill(bill);
    setDetailVisible(true);
  };

  const handlePay = (bill: Bill) => {
    payBill(bill.id);
    message.success(`账单 ${bill.ownerName}-${bill.monthKey} 已标记支付`);
  };

  const handleRegenerateAll = () => {
    regenerateAllBills();
    message.success('所有账单已重新生成');
  };

  const handleGenerateSingle = async () => {
    try {
      const values = await form.validateFields();
      generateBill(values.ownerId, values.month);
      message.success('账单已生成');
      setRegenerateModalVisible(false);
      form.resetFields();
    } catch (err) {
      // validation error
    }
  };

  const detailSwapRecords = useMemo<SwapRecord[]>(() => {
    if (!selectedBill) return [];
    return getSwapRecordsByOwnerAndMonth(selectedBill.ownerId, selectedBill.monthKey);
  }, [selectedBill, getSwapRecordsByOwnerAndMonth]);

  const statusTagRender = (v: string) => {
    if (v === 'paid') return <Tag color="success" icon={<CheckCircleOutlined />}>已支付</Tag>;
    if (v === 'pending') return <Tag color="processing" icon={<ClockCircleOutlined />}>处理中</Tag>;
    return <Tag color="warning" icon={<ClockCircleOutlined />}>待支付</Tag>;
  };

  const columns = [
    {
      title: '账单月份',
      dataIndex: 'monthKey',
      key: 'monthKey',
      width: 120,
      fixed: 'left' as const,
      render: (v: string) => <Tag color="blue"><CalendarOutlined /> {v}</Tag>
    },
    { title: '车主姓名', dataIndex: 'ownerName', key: 'ownerName', width: 100, render: (v: string, r: Bill) => (
      <Space direction="vertical" size={0} style={{ lineHeight: 1.2 }}>
        <Text strong>{v}</Text>
        <Text type="secondary" style={{ fontSize: 11 }}>{r.ownerPhone}</Text>
      </Space>
    )},
    {
      title: '换电次数',
      dataIndex: 'totalTimes',
      key: 'totalTimes',
      width: 100,
      render: (v: number) => <Text strong style={{ color: '#1677ff' }}>{v} 次</Text>
    },
    {
      title: '计费档位',
      key: 'tiers',
      render: (_: unknown, r: Bill) => (
        <Space size={4} wrap>
          {r.tierDetails.map((d) => (
            <Tag key={d.tierName} color="geekblue" style={{ margin: 2 }}>
              {d.tierName} × {d.times}
            </Tag>
          ))}
          {r.tierDetails.length === 0 && <Text type="secondary">-</Text>}
        </Space>
      )
    },
    {
      title: '账单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 120,
      render: (v: number) => <Text strong style={{ color: '#cf1322', fontSize: 16 }}>¥{v.toFixed(2)}</Text>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: statusTagRender
    },
    { title: '生成时间', dataIndex: 'createdAt', key: 'createdAt', width: 160 },
    {
      title: '月度明细',
      key: 'records',
      width: 110,
      render: (_: unknown, r: Bill) => {
        const recs = getSwapRecordsByOwnerAndMonth(r.ownerId, r.monthKey);
        return (
          <Tag color={recs.length > 0 ? 'cyan' : 'default'}>
            <DatabaseOutlined /> {recs.length} 条
          </Tag>
        );
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right' as const,
      render: (_: unknown, record: Bill) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {(record.status === 'unpaid' || record.status === 'pending') && (
            <Button type="link" size="small" icon={<PayCircleOutlined />} onClick={() => handlePay(record)}>
              标记支付
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={8} md={6}>
          <Card size="small">
            <Statistic
              title="账单总数"
              value={totalStats.total}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small">
            <Statistic
              title="待支付金额"
              value={totalStats.unpaidAmount}
              prefix="¥"
              precision={2}
              valueStyle={{ color: '#faad14' }}
              suffix={`/ ${totalStats.unpaidCount}笔`}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small">
            <Statistic
              title="已结算金额"
              value={totalStats.paidAmount}
              prefix="¥"
              precision={2}
              valueStyle={{ color: '#52c41a' }}
              suffix={`/ ${totalStats.paidCount}笔`}
            />
          </Card>
        </Col>
        <Col xs={12} sm={24} md={6}>
          <Card size="small">
            <Statistic
              title="累计换电次数"
              value={totalStats.totalTimes}
              suffix="次"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={16}>
          <Space wrap>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={[
                { value: 'all', label: '全部状态' },
                { value: 'unpaid', label: '待支付' },
                { value: 'paid', label: '已支付' },
                { value: 'pending', label: '处理中' }
              ]}
            />
            <Select
              allowClear
              placeholder="选择月份"
              value={monthFilter || undefined}
              onChange={(v) => setMonthFilter(v || '')}
              style={{ width: 160 }}
              options={monthKeys.map((k) => ({ value: k, label: k }))}
            />
            <Select
              allowClear
              showSearch
              placeholder="选择车主"
              value={ownerFilter || undefined}
              onChange={(v) => setOwnerFilter(v || '')}
              style={{ width: 220 }}
              options={owners.map((o) => ({ value: o.id, label: `${o.name}（${o.carPlate} / ${o.phone}）` }))}
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
            />
            <Text type="secondary">共 {filteredBills.length} 条账单</Text>
          </Space>
        </Col>
        <Col xs={24} md={8} style={{ textAlign: 'right' }}>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={handleRegenerateAll}>
              重新生成所有
            </Button>
            <Button type="primary" icon={<DollarOutlined />} onClick={() => setRegenerateModalVisible(true)}>
              生成指定账单
            </Button>
          </Space>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={filteredBills}
        rowKey="id"
        scroll={{ x: 1200 }}
        pagination={{ pageSize: 10 }}
        locale={{ emptyText: '暂无账单，可点击"生成指定账单"或"重新生成所有"' }}
      />

      <Modal
        title={selectedBill ? `账单详情：${selectedBill.ownerName} / ${selectedBill.monthKey}` : ''}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          selectedBill && (selectedBill.status === 'unpaid' || selectedBill.status === 'pending') && (
            <Button key="pay" type="primary" icon={<PayCircleOutlined />} onClick={() => {
              if (selectedBill) handlePay(selectedBill);
              setDetailVisible(false);
            }}>
              标记已支付
            </Button>
          ),
          <Button key="close" onClick={() => setDetailVisible(false)}>关闭</Button>
        ]}
        width={880}
        destroyOnClose
      >
        {selectedBill && (
          <div>
            <Descriptions
              title={
                <Space>
                  <FileTextOutlined />
                  <span>账单编号：{selectedBill.id}</span>
                  {statusTagRender(selectedBill.status)}
                </Space>
              }
              bordered
              size="small"
              column={2}
              style={{ marginBottom: 16 }}
            >
              <Descriptions.Item label="账单月份"><Text strong>{selectedBill.monthKey}</Text></Descriptions.Item>
              <Descriptions.Item label="车主姓名"><Text strong>{selectedBill.ownerName}</Text></Descriptions.Item>
              <Descriptions.Item label="联系电话">{selectedBill.ownerPhone}</Descriptions.Item>
              <Descriptions.Item label="换电总次数"><Text strong style={{ color: '#1677ff' }}>{selectedBill.totalTimes} 次</Text></Descriptions.Item>
              <Descriptions.Item label="生成时间">{selectedBill.createdAt}</Descriptions.Item>
              <Descriptions.Item label="支付时间">{selectedBill.paidAt || '-'}</Descriptions.Item>
            </Descriptions>

            <Divider orientation="left">
              <Space>
                <SwapOutlined />
                <span>阶梯计费明细</span>
              </Space>
            </Divider>
            <Table
              size="small"
              pagination={false}
              dataSource={selectedBill.tierDetails}
              rowKey="tierName"
              locale={{ emptyText: '无计费数据' }}
              columns={[
                { title: '计费档位', dataIndex: 'tierName', key: 'tierName', render: (v) => <Tag color="geekblue">{v}</Tag> },
                { title: '换电次数', dataIndex: 'times', key: 'times', width: 100, render: (v) => `${v} 次` },
                { title: '单价', dataIndex: 'unitPrice', key: 'unitPrice', width: 100, render: (v) => `¥${v.toFixed(2)}` },
                { title: '小计', dataIndex: 'subtotal', key: 'subtotal', width: 120, render: (v) => <Text strong style={{ color: '#cf1322' }}>¥{v.toFixed(2)}</Text> }
              ]}
              summary={(pageData) => (
                <Table.Summary fixed>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3} style={{ textAlign: 'right', fontWeight: 600 }}>
                      合计
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} style={{ fontWeight: 700, color: '#cf1322', fontSize: 16 }}>
                      ¥{pageData.reduce((s, d) => s + d.subtotal, 0).toFixed(2)}
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              )}
            />

            <Divider orientation="left" style={{ marginTop: 24 }}>
              <Space>
                <DatabaseOutlined />
                <span>月度换电明细（{detailSwapRecords.length} 条）</span>
              </Space>
            </Divider>
            {detailSwapRecords.length === 0 ? (
              <Empty description="该月份暂无换电记录" style={{ padding: 20 }} />
            ) : (
              <>
                <Alert
                  type="info"
                  showIcon
                  message={`以下 ${detailSwapRecords.length} 条换电记录是本账单的计费来源，可核对每条记录对应的站点和电池批次。`}
                  style={{ marginBottom: 12 }}
                />
                <Table
                  size="small"
                  pagination={false}
                  dataSource={detailSwapRecords}
                  rowKey="id"
                  columns={[
                    {
                      title: '序号',
                      key: 'idx',
                      width: 60,
                      render: (_: unknown, __: unknown, idx: number) => <Text type="secondary">#{idx + 1}</Text>
                    },
                    {
                      title: '换电时间',
                      dataIndex: 'swapDate',
                      key: 'swapDate',
                      width: 170,
                      render: (v) => (
                        <Space size={4}>
                          <CalendarOutlined style={{ color: '#1677ff' }} />
                          <Text>{v}</Text>
                        </Space>
                      )
                    },
                    {
                      title: '换电站点',
                      key: 'station',
                      width: 180,
                      render: (_: unknown, r: SwapRecord) => {
                        const st = stations.find((s) => s.id === r.stationId);
                        return (
                          <Space direction="vertical" size={0} style={{ lineHeight: 1.2 }}>
                            <Text strong className="flow-station">
                              <EnvironmentOutlined style={{ color: '#1677ff' }} /> {r.stationName || (st && st.name) || r.stationId}
                            </Text>
                            {st && <Text type="secondary" style={{ fontSize: 11 }}>{st.address}</Text>}
                          </Space>
                        );
                      }
                    },
                    {
                      title: '电池批次号',
                      dataIndex: 'batteryBatchNo',
                      key: 'batteryBatchNo',
                      width: 160,
                      render: (v) => <Tag color="blue">{v || '-'}</Tag>
                    },
                    {
                      title: '计费档位归属',
                      key: 'tier',
                      render: (_: unknown, r: SwapRecord, idx: number) => {
                        const seq = idx + 1;
                        let accTimes = 0;
                        let tierName = '-';
                        for (const td of selectedBill.tierDetails) {
                          accTimes += td.times;
                          if (seq <= accTimes) { tierName = td.tierName; break; }
                        }
                        return <Tag color="geekblue">{tierName}</Tag>;
                      }
                    },
                    {
                      title: '对账单次',
                      key: 'seq',
                      width: 100,
                      render: (_: unknown, __: unknown, idx: number) => {
                        const seq = idx + 1;
                        let accTimes = 0;
                        let unitPrice = 0;
                        let tierName = '';
                        for (const td of selectedBill.tierDetails) {
                          const from = accTimes + 1;
                          const to = accTimes + td.times;
                          if (seq >= from && seq <= to) {
                            unitPrice = td.unitPrice;
                            tierName = td.tierName;
                            break;
                          }
                          accTimes = to;
                        }
                        return (
                          <Space direction="vertical" size={0} style={{ lineHeight: 1.2 }}>
                            <Text>第 {seq} 次</Text>
                            <Text strong style={{ color: '#cf1322', fontSize: 12 }}>¥{unitPrice.toFixed(2)}</Text>
                          </Space>
                        );
                      }
                    }
                  ]}
                />
              </>
            )}

            <div style={{ marginTop: 20, padding: 16, background: '#fff7e6', borderRadius: 6, textAlign: 'center' }}>
              <Text type="secondary">本月应缴金额</Text>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#cf1322', marginTop: 4 }}>
                ¥{selectedBill.totalAmount.toFixed(2)}
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                平均单价：¥{(selectedBill.totalTimes > 0 ? selectedBill.totalAmount / selectedBill.totalTimes : 0).toFixed(2)}/次
              </Text>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title="生成指定账单"
        open={regenerateModalVisible}
        onOk={handleGenerateSingle}
        onCancel={() => setRegenerateModalVisible(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="ownerId" label="选择车主" rules={[{ required: true, message: '请选择车主' }]}>
            <Select
              showSearch
              placeholder="选择要生成账单的车主"
              options={owners.map((o) => ({ value: o.id, label: `${o.name}（${o.carPlate} / ${o.phone}）` }))}
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
          <Form.Item name="month" label="选择月份" rules={[{ required: true, message: '请选择月份' }]} initialValue={dayjs().format('YYYY-MM')}>
            <Select
              options={monthKeys.map((k) => ({ value: k, label: k }))}
              placeholder="选择账单月份"
            />
          </Form.Item>
          <Alert type="info" showIcon message="生成规则" description="系统将根据该车主当月换电次数，按当前配置的阶梯档位自动计算账单金额（按次累加）；若账单已存在将覆盖金额，原支付状态将被保留。" />
        </Form>
      </Modal>
    </div>
  );
};

export default BillPage;
