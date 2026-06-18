import React, { useState, useMemo } from 'react';
import {
  Table, Button, Tag, Modal, Form, Select, Space, message, Card, Row, Col,
  Descriptions, Divider, Typography, Statistic
} from 'antd';
import {
  FileTextOutlined, EyeOutlined, PayCircleOutlined, ReloadOutlined,
  DollarOutlined, CheckCircleOutlined, ClockCircleOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import type { Bill } from '../types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const BillPage: React.FC = () => {
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [regenerateModalVisible, setRegenerateModalVisible] = useState(false);
  const [form] = Form.useForm();

  const bills = useAppStore((s) => s.bills);
  const owners = useAppStore((s) => s.owners);
  const swapRecords = useAppStore((s) => s.swapRecords);
  const payBill = useAppStore((s) => s.payBill);
  const generateBill = useAppStore((s) => s.generateBill);
  const regenerateAllBills = useAppStore((s) => s.regenerateAllBills);

  const monthKeys = useMemo(() => {
    const keys = [...new Set(swapRecords.map((r) => r.monthKey))].sort().reverse();
    return keys;
  }, [swapRecords]);

  const filteredBills = bills.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchMonth = !monthFilter || b.monthKey === monthFilter;
    return matchStatus && matchMonth;
  });

  const totalStats = useMemo(() => {
    const unpaid = bills.filter((b) => b.status === 'unpaid');
    const paid = bills.filter((b) => b.status === 'paid');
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

  const columns = [
    {
      title: '账单月份',
      dataIndex: 'monthKey',
      key: 'monthKey',
      width: 120,
      render: (v: string) => <Tag color="blue">{v}</Tag>
    },
    { title: '车主姓名', dataIndex: 'ownerName', key: 'ownerName', width: 100 },
    { title: '联系电话', dataIndex: 'ownerPhone', key: 'ownerPhone', width: 130 },
    {
      title: '换电次数',
      dataIndex: 'totalTimes',
      key: 'totalTimes',
      width: 100,
      render: (v: number) => <Text strong>{v} 次</Text>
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
      render: (v: string) => v === 'paid'
        ? <Tag color="success" icon={<CheckCircleOutlined />}>已支付</Tag>
        : <Tag color="warning" icon={<ClockCircleOutlined />}>待支付</Tag>
    },
    { title: '生成时间', dataIndex: 'createdAt', key: 'createdAt', width: 160 },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right' as const,
      render: (_: unknown, record: Bill) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {record.status === 'unpaid' && (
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
        <Col xs={24} md={14}>
          <Space>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={[
                { value: 'all', label: '全部状态' },
                { value: 'unpaid', label: '待支付' },
                { value: 'paid', label: '已支付' }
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
          </Space>
        </Col>
        <Col xs={24} md={10} style={{ textAlign: 'right' }}>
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
        scroll={{ x: 1100 }}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="账单详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          selectedBill?.status === 'unpaid' && (
            <Button key="pay" type="primary" icon={<PayCircleOutlined />} onClick={() => {
              if (selectedBill) handlePay(selectedBill);
              setDetailVisible(false);
            }}>
              标记已支付
            </Button>
          ),
          <Button key="close" onClick={() => setDetailVisible(false)}>关闭</Button>
        ]}
        width={640}
        destroyOnClose
      >
        {selectedBill && (
          <div>
            <Descriptions
              title={
                <Space>
                  <FileTextOutlined />
                  <span>账单编号：{selectedBill.id}</span>
                  {selectedBill.status === 'paid'
                    ? <Tag color="success" icon={<CheckCircleOutlined />}>已支付</Tag>
                    : <Tag color="warning" icon={<ClockCircleOutlined />}>待支付</Tag>}
                </Space>
              }
              bordered
              size="small"
              column={2}
              style={{ marginBottom: 16 }}
            >
              <Descriptions.Item label="账单月份">{selectedBill.monthKey}</Descriptions.Item>
              <Descriptions.Item label="车主姓名">{selectedBill.ownerName}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{selectedBill.ownerPhone}</Descriptions.Item>
              <Descriptions.Item label="换电总次数">{selectedBill.totalTimes} 次</Descriptions.Item>
              <Descriptions.Item label="生成时间">{selectedBill.createdAt}</Descriptions.Item>
              <Descriptions.Item label="支付时间">{selectedBill.paidAt || '-'}</Descriptions.Item>
            </Descriptions>

            <Divider orientation="left">阶梯计费明细</Divider>
            <Table
              size="small"
              pagination={false}
              dataSource={selectedBill.tierDetails}
              rowKey="tierName"
              columns={[
                { title: '计费档位', dataIndex: 'tierName', key: 'tierName' },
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

            <div style={{ marginTop: 20, padding: 16, background: '#fff7e6', borderRadius: 6, textAlign: 'center' }}>
              <Text type="secondary">本月应缴金额</Text>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#cf1322', marginTop: 4 }}>
                ¥{selectedBill.totalAmount.toFixed(2)}
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                平均单价：¥{(selectedBill.totalAmount / selectedBill.totalTimes).toFixed(2)}/次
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
          <Text type="secondary">系统将根据该车主当月换电次数，按阶梯档位自动计算账单金额。</Text>
        </Form>
      </Modal>
    </div>
  );
};

export default BillPage;
