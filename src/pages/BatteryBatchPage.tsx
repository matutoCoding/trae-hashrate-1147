import React, { useState } from 'react';
import { Table, Button, Tag, Modal, Form, Input, DatePicker, InputNumber, Select, Space, Popconfirm, message, Row, Col, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import type { BatteryBatch } from '../types';
import { useAppStore } from '../store/useAppStore';
import dayjs from 'dayjs';

const { Option } = Select;

const BatteryBatchPage: React.FC = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatteryBatch | null>(null);
  const [form] = Form.useForm();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [keyword, setKeyword] = useState('');

  const batteryBatches = useAppStore((s) => s.batteryBatches);
  const addBatteryBatch = useAppStore((s) => s.addBatteryBatch);
  const updateBatteryBatch = useAppStore((s) => s.updateBatteryBatch);
  const deleteBatteryBatch = useAppStore((s) => s.deleteBatteryBatch);

  const filteredBatches = batteryBatches.filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchKeyword = !keyword || b.batchNo.includes(keyword) || b.manufacturer.includes(keyword);
    return matchStatus && matchKeyword;
  });

  const handleAdd = () => {
    setEditingBatch(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: BatteryBatch) => {
    setEditingBatch(record);
    form.setFieldsValue({
      ...record,
      productionDate: dayjs(record.productionDate),
      expiryDate: dayjs(record.expiryDate)
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data = {
        ...values,
        productionDate: values.productionDate.format('YYYY-MM-DD'),
        expiryDate: values.expiryDate.format('YYYY-MM-DD')
      };
      if (editingBatch) {
        updateBatteryBatch(editingBatch.id, data);
        message.success('批次信息更新成功');
      } else {
        addBatteryBatch(data);
        message.success('批次登记成功');
      }
      setModalVisible(false);
    } catch (err) {
      // Validation error
    }
  };

  const handleDelete = (id: string) => {
    deleteBatteryBatch(id);
    message.success('删除成功');
  };

  const statusMap = {
    normal: { color: 'green', text: '正常' },
    warning: { color: 'orange', text: '质量隐患' },
    recalled: { color: 'red', text: '已召回' }
  };

  const columns = [
    {
      title: '批次号',
      dataIndex: 'batchNo',
      key: 'batchNo',
      width: 160,
      render: (v: string, r: BatteryBatch) => (
        <Space>
          <strong>{v}</strong>
          {r.status === 'warning' && <ExclamationCircleOutlined style={{ color: '#faad14' }} />}
        </Space>
      )
    },
    {
      title: '生产厂商',
      dataIndex: 'manufacturer',
      key: 'manufacturer',
      width: 120
    },
    {
      title: '生产日期',
      dataIndex: 'productionDate',
      key: 'productionDate',
      width: 120
    },
    {
      title: '有效期至',
      dataIndex: 'expiryDate',
      key: 'expiryDate',
      width: 120,
      render: (v: string) => {
        const daysLeft = dayjs(v).diff(dayjs(), 'day');
        const nearExpiry = daysLeft < 180;
        return (
          <Space>
            <span>{v}</span>
            {nearExpiry && <Tag color="orange">剩余{daysLeft}天</Tag>}
          </Space>
        );
      }
    },
    {
      title: '数量（块）',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      render: (v: number) => <strong>{v}</strong>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: keyof typeof statusMap) => (
        <Tag color={statusMap[v].color} className="batch-status-tag">
          {statusMap[v].text}
        </Tag>
      )
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      render: (v: string) => v || '-'
    },
    {
      title: '登记时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right' as const,
      render: (_: unknown, record: BatteryBatch) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除该批次？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12}>
          <Space>
            <Input.Search
              placeholder="搜索批次号/厂商"
              allowClear
              style={{ width: 260 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={(v) => setKeyword(v)}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={[
                { value: 'all', label: '全部状态' },
                { value: 'normal', label: '正常' },
                { value: 'warning', label: '质量隐患' },
                { value: 'recalled', label: '已召回' }
              ]}
            />
          </Space>
        </Col>
        <Col xs={24} md={12} style={{ textAlign: 'right' }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            登记新批次
          </Button>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}>
          <Card size="small" className="normal-card">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 600, color: '#52c41a' }}>
                {batteryBatches.filter((b) => b.status === 'normal').length}
              </div>
              <div style={{ fontSize: 13, color: '#666' }}>正常批次</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" className="warning-card">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 600, color: '#faad14' }}>
                {batteryBatches.filter((b) => b.status === 'warning').length}
              </div>
              <div style={{ fontSize: 13, color: '#666' }}>质量隐患</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" className="recall-card">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 600, color: '#ff4d4f' }}>
                {batteryBatches.filter((b) => b.status === 'recalled').length}
              </div>
              <div style={{ fontSize: 13, color: '#666' }}>已召回</div>
            </div>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" style={{ background: '#e6f4ff', border: '1px solid #91caff' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 600, color: '#1677ff' }}>
                {batteryBatches.reduce((sum, b) => sum + b.quantity, 0)}
              </div>
              <div style={{ fontSize: 13, color: '#666' }}>电池总数量</div>
            </div>
          </Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={filteredBatches}
        rowKey="id"
        scroll={{ x: 1000 }}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={editingBatch ? '编辑电池批次' : '登记新电池批次'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={560}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="batchNo"
            label="批次号"
            rules={[{ required: true, message: '请输入批次号' }]}
          >
            <Input placeholder="如：BAT-2026-0601-A" />
          </Form.Item>
          <Form.Item
            name="manufacturer"
            label="生产厂商"
            rules={[{ required: true, message: '请输入生产厂商' }]}
          >
            <Input placeholder="如：宁德时代" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="productionDate"
                label="生产日期"
                rules={[{ required: true, message: '请选择生产日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="expiryDate"
                label="有效期至"
                rules={[{ required: true, message: '请选择有效期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="quantity"
                label="数量（块）"
                rules={[{ required: true, message: '请输入数量' }]}
              >
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
                rules={[{ required: true, message: '请选择状态' }]}
                initialValue="normal"
              >
                <Select>
                  <Option value="normal">正常</Option>
                  <Option value="warning">质量隐患</Option>
                  <Option value="recalled">已召回</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default BatteryBatchPage;
