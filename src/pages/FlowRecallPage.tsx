import React, { useState, useMemo } from 'react';
import {
  Tabs, Table, Select, Input, Tag, Button, Modal, Form, DatePicker, InputNumber,
  Space, message, Card, Row, Col, List, Divider, Typography, Progress,
  Descriptions, Alert
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EnvironmentOutlined, UserOutlined,
  SendOutlined, CheckCircleOutlined, BellOutlined, RiseOutlined,
  ClockCircleOutlined, CheckSquareOutlined, InboxOutlined
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import type { BatteryFlow, RecallNotice, RecallTask, StationRecallStatus, OwnerRecallStatus } from '../types';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const stationStatusMap: Record<StationRecallStatus, { color: string; text: string; icon: React.ReactNode }> = {
  pending: { color: 'default', text: '待通知', icon: <ClockCircleOutlined /> },
  notified: { color: 'processing', text: '已通知', icon: <SendOutlined /> },
  recycled: { color: 'success', text: '已回收', icon: <InboxOutlined /> }
};

const ownerStatusMap: Record<OwnerRecallStatus, { color: string; text: string; icon: React.ReactNode }> = {
  pending: { color: 'default', text: '待通知', icon: <ClockCircleOutlined /> },
  notified: { color: 'processing', text: '已通知', icon: <SendOutlined /> },
  processed: { color: 'success', text: '已处理', icon: <CheckSquareOutlined /> }
};

const overallStatusMap: Record<RecallTask['overallStatus'], { color: string; text: string }> = {
  pending: { color: 'default', text: '待启动' },
  processing: { color: 'processing', text: '处理中' },
  completed: { color: 'success', text: '已完成' }
};

const FlowRecallPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('trace');
  const [searchBatchNo, setSearchBatchNo] = useState('');
  const [flowModalVisible, setFlowModalVisible] = useState(false);
  const [recallModalVisible, setRecallModalVisible] = useState(false);
  const [selectedBatchForRecall, setSelectedBatchForRecall] = useState<string>('');
  const [taskDetailVisible, setTaskDetailVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState<RecallTask | null>(null);
  const [flowForm] = Form.useForm();
  const [recallForm] = Form.useForm();

  const batteryBatches = useAppStore((s) => s.batteryBatches);
  const batteryFlows = useAppStore((s) => s.batteryFlows);
  const stations = useAppStore((s) => s.stations);
  const owners = useAppStore((s) => s.owners);
  const recallNotices = useAppStore((s) => s.recallNotices);
  const recallTasks = useAppStore((s) => s.recallTasks);
  const addBatteryFlow = useAppStore((s) => s.addBatteryFlow);
  const addRecallNotice = useAppStore((s) => s.addRecallNotice);
  const sendRecallNotice = useAppStore((s) => s.sendRecallNotice);
  const completeRecallNotice = useAppStore((s) => s.completeRecallNotice);
  const createRecallTaskFromBatch = useAppStore((s) => s.createRecallTaskFromBatch);
  const notifyRecallItem = useAppStore((s) => s.notifyRecallItem);
  const recycleStationItem = useAppStore((s) => s.recycleStationItem);
  const processOwnerItem = useAppStore((s) => s.processOwnerItem);
  const markRecallTaskCompleted = useAppStore((s) => s.markRecallTaskCompleted);

  const batchOptions = batteryBatches.map((b) => ({ value: b.batchNo, label: b.batchNo }));

  const traceFlows = useMemo(() => {
    if (!searchBatchNo) return batteryFlows;
    return batteryFlows.filter((f) => f.batchNo.toLowerCase().includes(searchBatchNo.toLowerCase()));
  }, [searchBatchNo, batteryFlows]);

  const reverseQueryResult = useMemo(() => {
    if (!searchBatchNo) return null;
    const flows = batteryFlows.filter((f) => f.batchNo.toLowerCase().includes(searchBatchNo.toLowerCase()));
    const stationFlows = flows.filter((f) => f.type === 'station');
    const ownerFlows = flows.filter((f) => f.type === 'owner');
    const stationStats: Record<string, { name: string; count: number; address: string; phone: string }> = {};
    stationFlows.forEach((f) => {
      const station = stations.find((s) => s.id === f.targetId);
      if (!stationStats[f.targetId]) {
        stationStats[f.targetId] = { name: f.targetName, count: 0, address: station?.address || '', phone: station?.phone || '' };
      }
      stationStats[f.targetId].count += f.quantity;
    });
    return {
      flows,
      stationStats,
      ownerFlows,
      batch: batteryBatches.find((b) => b.batchNo.toLowerCase() === searchBatchNo.toLowerCase()),
      existingTask: recallTasks.find((t) => t.batchNo.toLowerCase() === searchBatchNo.toLowerCase())
    };
  }, [searchBatchNo, batteryFlows, stations, batteryBatches, recallTasks]);

  const taskStatistics = useMemo(() => {
    const total = recallTasks.length;
    const pending = recallTasks.filter((t) => t.overallStatus === 'pending').length;
    const processing = recallTasks.filter((t) => t.overallStatus === 'processing').length;
    const completed = recallTasks.filter((t) => t.overallStatus === 'completed').length;
    const totalStations = recallTasks.reduce((s, t) => s + t.stations.length, 0);
    const totalOwners = recallTasks.reduce((s, t) => s + t.owners.length, 0);
    const stationNotified = recallTasks.reduce((s, t) => s + t.stations.filter((x) => x.status !== 'pending').length, 0);
    const ownerNotified = recallTasks.reduce((s, t) => s + t.owners.filter((x) => x.status !== 'pending').length, 0);
    return { total, pending, processing, completed, totalStations, totalOwners, stationNotified, ownerNotified };
  }, [recallTasks]);

  const handleAddFlow = async () => {
    try {
      const values = await flowForm.validateFields();
      const targetType = values.type;
      const targetId = targetType === 'station' ? values.stationId : values.ownerId;
      const target = targetType === 'station' ? stations.find((s) => s.id === targetId) : owners.find((o) => o.id === targetId);
      if (!target) { message.error('请选择目标'); return; }
      addBatteryFlow({
        batchNo: values.batchNo, type: targetType, targetId, targetName: target.name,
        targetPhone: targetType === 'owner' ? (target as typeof owners[0]).phone : undefined,
        quantity: values.quantity, flowDate: values.flowDate.format('YYYY-MM-DD'),
        operator: values.operator || '管理员', remark: values.remark
      });
      message.success('流向记录已添加');
      setFlowModalVisible(false);
      flowForm.resetFields();
    } catch (err) { /* noop */ }
  };

  const handleCreateRecallTask = () => {
    if (!searchBatchNo) { message.warning('请先选择或输入批次号'); return; }
    if (reverseQueryResult?.existingTask) {
      message.warning('该批次已存在召回任务，可在"召回任务管理"中查看');
      setSelectedTask(reverseQueryResult.existingTask);
      setTaskDetailVisible(true);
      return;
    }
    const task = createRecallTaskFromBatch(searchBatchNo);
    message.success(`召回任务已生成（共 ${task.stations.length} 站点 / ${task.owners.length} 车主）`);
    setSelectedTask(task);
    setTaskDetailVisible(true);
  };

  const handleCreateRecall = (batchNo?: string) => {
    if (batchNo) { setSelectedBatchForRecall(batchNo); recallForm.setFieldsValue({ batchNo }); }
    setRecallModalVisible(true);
  };

  const handleSendRecall = async () => {
    try {
      const values = await recallForm.validateFields();
      const batchNo = values.batchNo;
      const relatedFlows = batteryFlows.filter((f) => f.batchNo === batchNo);
      const targets = [...new Set(relatedFlows.map((f) => f.targetId))];
      addRecallNotice({ batchNo, title: values.title, content: values.content, targets, status: 'draft' });
      message.success('召回通知已创建');
      setRecallModalVisible(false);
      recallForm.resetFields();
      setActiveTab('notice');
    } catch (err) { /* noop */ }
  };

  const handleViewTask = (task: RecallTask) => {
    setSelectedTask(task);
    setTaskDetailVisible(true);
  };

  const handleNotifyStation = (taskId: string, idx: number) => {
    notifyRecallItem(taskId, { type: 'station', index: idx });
    message.success('已向站点发送召回通知');
    const updated = recallTasks.find((t) => t.id === taskId);
    if (updated) setSelectedTask({ ...updated, stations: updated.stations.map((s, i) => i === idx ? { ...s, status: 'notified', notifiedAt: dayjs().format('YYYY-MM-DD HH:mm:ss') } : s) });
  };
  const handleRecycleStation = (taskId: string, idx: number) => {
    recycleStationItem(taskId, idx);
    message.success('已标记站点电池回收完成');
  };
  const handleNotifyOwner = (taskId: string, idx: number) => {
    notifyRecallItem(taskId, { type: 'owner', index: idx });
    message.success('已向车主发送召回短信');
  };
  const handleProcessOwner = (taskId: string, idx: number) => {
    processOwnerItem(taskId, idx);
    message.success('已标记车主处理完成');
  };

  const flowColumns = [
    { title: '流向日期', dataIndex: 'flowDate', key: 'flowDate', width: 120 },
    { title: '批次号', dataIndex: 'batchNo', key: 'batchNo', width: 160, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '流向类型', dataIndex: 'type', key: 'type', width: 100, render: (v: string) => v === 'station' ? <Tag color="processing">→ 站点</Tag> : <Tag color="success">→ 车主</Tag> },
    {
      title: '目标', key: 'target',
      render: (_: unknown, r: BatteryFlow) => (
        <Space>
          {r.type === 'station' ? <EnvironmentOutlined style={{ color: '#1677ff' }} /> : <UserOutlined style={{ color: '#52c41a' }} />}
          <Text strong>{r.targetName}</Text>
          {r.targetPhone && <Text type="secondary">（{r.targetPhone}）</Text>}
        </Space>
      )
    },
    { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 80, render: (v: number) => <strong>{v}</strong> },
    { title: '操作人', dataIndex: 'operator', key: 'operator', width: 100 },
    { title: '备注', dataIndex: 'remark', key: 'remark', render: (v: string) => v || '-' }
  ];

  const recallColumns = [
    { title: '通知标题', dataIndex: 'title', key: 'title', width: 200 },
    { title: '关联批次', dataIndex: 'batchNo', key: 'batchNo', width: 160, render: (v: string) => <Tag color="red">{v}</Tag> },
    { title: '通知内容', dataIndex: 'content', key: 'content', ellipsis: true },
    { title: '涉及对象', key: 'targets', width: 120, render: (_: unknown, r: RecallNotice) => <Tag>{r.targets.length} 个</Tag> },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 100,
      render: (v: string) => {
        const map: Record<string, { color: string; text: string }> = {
          draft: { color: 'default', text: '草稿' }, sent: { color: 'processing', text: '已发送' }, completed: { color: 'success', text: '已完成' }
        };
        return <Tag color={map[v].color}>{map[v].text}</Tag>;
      }
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 160 },
    { title: '发送时间', dataIndex: 'sentAt', key: 'sentAt', width: 160, render: (v: string) => v || '-' },
    {
      title: '操作', key: 'actions', width: 180,
      render: (_: unknown, r: RecallNotice) => (
        <Space size="small">
          {r.status === 'draft' && <Button type="link" size="small" icon={<SendOutlined />} onClick={() => sendRecallNotice(r.id)}>发送</Button>}
          {r.status === 'sent' && <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => { completeRecallNotice(r.id); message.success('召回已标记完成'); }}>完成</Button>}
        </Space>
      )
    }
  ];

  const taskColumns = [
    { title: '任务编号', dataIndex: 'id', key: 'id', width: 160, render: (v: string) => <Text code>{v}</Text> },
    { title: '关联批次', dataIndex: 'batchNo', key: 'batchNo', width: 170, render: (v: string) => <Tag color="red">{v}</Tag> },
    { title: '生产厂商', dataIndex: 'manufacturer', key: 'manufacturer', width: 110 },
    {
      title: '站点进度', key: 'stationProg', width: 160,
      render: (_: unknown, r: RecallTask) => {
        const done = r.stations.filter((s) => s.status === 'recycled').length;
        const pct = r.stations.length > 0 ? Math.round((done / r.stations.length) * 100) : 0;
        return <Progress percent={pct} size="small" format={() => `${done}/${r.stations.length}`} />;
      }
    },
    {
      title: '车主进度', key: 'ownerProg', width: 160,
      render: (_: unknown, r: RecallTask) => {
        const done = r.owners.filter((o) => o.status === 'processed').length;
        const pct = r.owners.length > 0 ? Math.round((done / r.owners.length) * 100) : 0;
        return <Progress percent={pct} size="small" format={() => `${done}/${r.owners.length}`} />;
      }
    },
    {
      title: '总进度', key: 'allProg', width: 180,
      render: (_: unknown, r: RecallTask) => {
        const total = r.stations.length + r.owners.length;
        const done = r.stations.filter((s) => s.status === 'recycled').length + r.owners.filter((o) => o.status === 'processed').length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return <Progress percent={pct} size="small" strokeColor={pct === 100 ? '#52c41a' : '#1677ff'} />;
      }
    },
    {
      title: '任务状态', dataIndex: 'overallStatus', key: 'overallStatus', width: 100,
      render: (v: RecallTask['overallStatus']) => (
        <Tag color={overallStatusMap[v].color} style={{ margin: 0 }}>{overallStatusMap[v].text}</Tag>
      )
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 160 },
    {
      title: '操作', key: 'actions', width: 150,
      render: (_: unknown, r: RecallTask) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlinedDummy />} onClick={() => handleViewTask(r)}>查看详情</Button>
          {r.overallStatus !== 'completed' && (
            <Button type="link" size="small" icon={<CheckCircleOutlined />} onClick={() => { markRecallTaskCompleted(r.id); message.success('已手动标记任务完成'); }}>完成</Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'trace',
            label: '批次流向追踪',
            children: (
              <div>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                  <Col xs={24} md={14}>
                    <Space>
                      <Input placeholder="输入批次号追踪流向" prefix={<SearchOutlined />} allowClear style={{ width: 320 }} value={searchBatchNo} onChange={(e) => setSearchBatchNo(e.target.value)} />
                      <Select placeholder="选择批次号" allowClear style={{ width: 200 }} options={batchOptions} value={searchBatchNo || undefined} onChange={(v) => setSearchBatchNo(v || '')} />
                    </Space>
                  </Col>
                  <Col xs={24} md={10} style={{ textAlign: 'right' }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setFlowModalVisible(true)}>登记流向</Button>
                  </Col>
                </Row>

                {searchBatchNo && reverseQueryResult && (
                  <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={8}>
                      <Card size="small" className={
                        reverseQueryResult.batch?.status === 'warning' ? 'warning-card' :
                        reverseQueryResult.batch?.status === 'recalled' ? 'recall-card' : 'normal-card'
                      }>
                        <Text type="secondary">批次信息</Text>
                        <div style={{ marginTop: 8 }}>
                          <Title level={5} style={{ margin: 0 }}>{reverseQueryResult.batch?.batchNo}</Title>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {reverseQueryResult.batch?.manufacturer} · {reverseQueryResult.batch?.quantity}块
                          </Text>
                          <div style={{ marginTop: 8 }}>
                            <Tag color={reverseQueryResult.batch?.status === 'normal' ? 'green' : reverseQueryResult.batch?.status === 'warning' ? 'orange' : 'red'}>
                              {reverseQueryResult.batch?.status === 'normal' ? '正常' : reverseQueryResult.batch?.status === 'warning' ? '质量隐患' : '已召回'}
                            </Tag>
                          </div>
                        </div>
                        {reverseQueryResult.batch?.status !== 'recalled' && (
                          <Space direction="vertical" size={8} style={{ width: '100%', marginTop: 12 }}>
                            <Button block danger type={reverseQueryResult.batch?.status === 'warning' ? 'primary' : 'default'} size="small" icon={<BellOutlined />} onClick={() => handleCreateRecall(reverseQueryResult.batch?.batchNo)}>
                              发起召回通知
                            </Button>
                            <Button block type="primary" size="small" icon={<RiseOutlined />} onClick={handleCreateRecallTask}>
                              {reverseQueryResult.existingTask ? '查看召回任务' : '生成召回任务'}
                            </Button>
                          </Space>
                        )}
                      </Card>
                    </Col>
                    <Col xs={24} md={8}>
                      <Card size="small" title={`涉事站点（${Object.keys(reverseQueryResult.stationStats).length}）`}>
                        <List size="small" dataSource={Object.values(reverseQueryResult.stationStats)} locale={{ emptyText: '暂无流向站点' }}
                          renderItem={(s) => (
                            <List.Item>
                              <Space direction="vertical" size={0} style={{ width: '100%' }}>
                                <Text strong className="flow-station"><EnvironmentOutlined /> {s.name}</Text>
                                <Text type="secondary" style={{ fontSize: 12 }}>{s.address}</Text>
                                <Space><Tag>{s.count} 块</Tag><Text type="secondary" style={{ fontSize: 12 }}>{s.phone}</Text></Space>
                              </Space>
                            </List.Item>
                          )}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} md={8}>
                      <Card size="small" title={`涉事车主（${reverseQueryResult.ownerFlows.length}）`}>
                        <List size="small" dataSource={reverseQueryResult.ownerFlows} locale={{ emptyText: '暂无流向车主' }}
                          renderItem={(f) => (
                            <List.Item>
                              <Space direction="vertical" size={0} style={{ width: '100%' }}>
                                <Text strong className="flow-owner"><UserOutlined /> {f.targetName}</Text>
                                <Text type="secondary" style={{ fontSize: 12 }}>{f.flowDate} · {f.targetPhone}</Text>
                              </Space>
                            </List.Item>
                          )}
                        />
                      </Card>
                    </Col>
                  </Row>
                )}

                <Table columns={flowColumns} dataSource={traceFlows} rowKey="id" scroll={{ x: 900 }} pagination={{ pageSize: 10 }} />
              </div>
            )
          },
          {
            key: 'reverse',
            label: '按批号反查召回',
            children: (
              <div>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                  <Col xs={24} md={16}>
                    <Select
                      showSearch allowClear
                      placeholder="选择或输入要反查的批次号（支持模糊搜索）"
                      style={{ width: 400 }}
                      options={batchOptions}
                      value={searchBatchNo || undefined}
                      onChange={(v) => setSearchBatchNo(v || '')}
                      filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    />
                  </Col>
                  <Col xs={24} md={8}>
                    <Text type="secondary">选择批次后将展示其完整流向链路，便于发起召回</Text>
                  </Col>
                </Row>

                {!searchBatchNo ? (
                  <div style={{ textAlign: 'center', padding: 60, color: '#999' }}>
                    <SearchOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
                    <div>请先选择一个电池批次号进行反查</div>
                  </div>
                ) : reverseQueryResult ? (
                  <div>
                    <Card size="small" style={{ marginBottom: 16 }}>
                      <Row justify="space-between" align="middle">
                        <Col flex="auto">
                          <Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
                            批次 {reverseQueryResult.batch?.batchNo} 流向分析报告
                          </Title>
                        </Col>
                        <Col flex="280px" style={{ textAlign: 'right' }}>
                          <Space>
                            <Button icon={<BellOutlined />} onClick={() => handleCreateRecall(searchBatchNo)}>
                              发起召回通知
                            </Button>
                            <Button type="primary" icon={<RiseOutlined />} onClick={handleCreateRecallTask}>
                              {reverseQueryResult.existingTask ? '查看召回任务' : '生成召回任务'}
                            </Button>
                          </Space>
                        </Col>
                      </Row>
                      <Row gutter={16}>
                        <Col xs={12} sm={6}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 600, color: '#1677ff' }}>{reverseQueryResult.flows.length}</div><div style={{ fontSize: 12, color: '#999' }}>流向记录</div></div></Col>
                        <Col xs={12} sm={6}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 600, color: '#1677ff' }}>{Object.keys(reverseQueryResult.stationStats).length}</div><div style={{ fontSize: 12, color: '#999' }}>涉事站点</div></div></Col>
                        <Col xs={12} sm={6}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 600, color: '#52c41a' }}>{reverseQueryResult.ownerFlows.length}</div><div style={{ fontSize: 12, color: '#999' }}>涉事车主</div></div></Col>
                        <Col xs={12} sm={6}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 600, color: '#faad14' }}>{reverseQueryResult.flows.reduce((sum, f) => sum + f.quantity, 0)}</div><div style={{ fontSize: 12, color: '#999' }}>涉事电池总数</div></div></Col>
                      </Row>
                    </Card>

                    <Divider orientation="left">涉事站点明细</Divider>
                    <Table size="small" pagination={false} rowKey="name" dataSource={Object.values(reverseQueryResult.stationStats)}
                      columns={[
                        { title: '站点名称', dataIndex: 'name', key: 'name', render: (v) => <Text strong className="flow-station">{v}</Text> },
                        { title: '地址', dataIndex: 'address', key: 'address' },
                        { title: '联系电话', dataIndex: 'phone', key: 'phone' },
                        { title: '电池数量', dataIndex: 'count', key: 'count', width: 100, render: (v) => <Tag color="blue">{v} 块</Tag> }
                      ]}
                    />

                    <Divider orientation="left" style={{ marginTop: 24 }}>涉事车主明细</Divider>
                    <Table size="small" pagination={false} rowKey="id" dataSource={reverseQueryResult.ownerFlows}
                      columns={[
                        { title: '车主姓名', dataIndex: 'targetName', key: 'targetName', render: (v) => <Text strong className="flow-owner">{v}</Text> },
                        { title: '联系电话', dataIndex: 'targetPhone', key: 'targetPhone' },
                        { title: '流向日期', dataIndex: 'flowDate', key: 'flowDate', width: 120 },
                        { title: '操作人', dataIndex: 'operator', key: 'operator', width: 100 }
                      ]}
                    />

                    <div style={{ marginTop: 24, textAlign: 'center' }}>
                      <Space>
                        <Button size="large" icon={<BellOutlined />} onClick={() => handleCreateRecall(searchBatchNo)}>
                          发起召回通知
                        </Button>
                        <Button type="primary" danger size="large" icon={<RiseOutlined />} onClick={handleCreateRecallTask}>
                          {reverseQueryResult.existingTask ? '查看对应召回任务' : '一键生成召回任务'}
                        </Button>
                      </Space>
                    </div>
                  </div>
                ) : null}
              </div>
            )
          },
          {
            key: 'tasks',
            label: `召回任务管理${taskStatistics.total ? `（${taskStatistics.processing + taskStatistics.pending}）` : ''}`,
            children: (
              <div>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="任务总数" value={taskStatistics.total} /></Card>
                  </Col>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="待启动" value={taskStatistics.pending} valueStyle={{ color: '#999' }} /></Card>
                  </Col>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="处理中" value={taskStatistics.processing} valueStyle={{ color: '#1677ff' }} /></Card>
                  </Col>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="已完成" value={taskStatistics.completed} valueStyle={{ color: '#52c41a' }} /></Card>
                  </Col>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="涉站点" value={taskStatistics.stationNotified} suffix={`/ ${taskStatistics.totalStations}`} /></Card>
                  </Col>
                  <Col xs={12} sm={8} md={4}>
                    <Card size="small"><Statistic label="涉车主" value={taskStatistics.ownerNotified} suffix={`/ ${taskStatistics.totalOwners}`} /></Card>
                  </Col>
                </Row>

                {recallTasks.length === 0 ? (
                  <Alert type="info" showIcon message="暂无召回任务" description="可在「按批号反查召回」中选择隐患批次，一键生成召回任务。" />
                ) : (
                  <Table columns={taskColumns} dataSource={recallTasks} rowKey="id" scroll={{ x: 1200 }} pagination={{ pageSize: 10 }} />
                )}
              </div>
            )
          },
          {
            key: 'notice',
            label: '召回通知管理',
            children: (
              <div>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                  <Col xs={24} md={12}>
                    <Space>
                      <Tag color="default">草稿：{recallNotices.filter((n) => n.status === 'draft').length}</Tag>
                      <Tag color="processing">已发送：{recallNotices.filter((n) => n.status === 'sent').length}</Tag>
                      <Tag color="success">已完成：{recallNotices.filter((n) => n.status === 'completed').length}</Tag>
                    </Space>
                  </Col>
                  <Col xs={24} md={12} style={{ textAlign: 'right' }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => handleCreateRecall()}>创建召回通知</Button>
                  </Col>
                </Row>
                <Table columns={recallColumns} dataSource={recallNotices} rowKey="id" scroll={{ x: 1000 }} pagination={{ pageSize: 10 }} locale={{ emptyText: '暂无召回通知，可点击右上角创建' }} />
              </div>
            )
          }
        ]}
      />

      <Modal title="登记流向" open={flowModalVisible} onOk={handleAddFlow} onCancel={() => setFlowModalVisible(false)} width={560} destroyOnClose>
        <Form form={flowForm} layout="vertical">
          <Form.Item name="batchNo" label="批次号" rules={[{ required: true, message: '请选择批次' }]}>
            <Select options={batchOptions} placeholder="选择电池批次" />
          </Form.Item>
          <Form.Item name="type" label="流向类型" rules={[{ required: true, message: '请选择流向类型' }]} initialValue="station">
            <Select options={[{ value: 'station', label: '流向站点' }, { value: 'owner', label: '流向车主' }]} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(p, c) => p.type !== c.type}>
            {({ getFieldValue }) => getFieldValue('type') === 'station' ? (
              <Form.Item name="stationId" label="目标站点" rules={[{ required: true, message: '请选择站点' }]}>
                <Select showSearch options={stations.map((s) => ({ value: s.id, label: `${s.name}（${s.address}）` }))} filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())} />
              </Form.Item>
            ) : (
              <Form.Item name="ownerId" label="目标车主" rules={[{ required: true, message: '请选择车主' }]}>
                <Select showSearch options={owners.map((o) => ({ value: o.id, label: `${o.name}（${o.phone} / ${o.carPlate}）` }))} filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())} />
              </Form.Item>
            )}
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="quantity" label="数量" rules={[{ required: true, message: '请输入数量' }]} initialValue={1}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="flowDate" label="流向日期" rules={[{ required: true, message: '请选择日期' }]} initialValue={dayjs()}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="operator" label="操作人" initialValue="管理员"><Input /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="创建召回通知" open={recallModalVisible} onOk={handleSendRecall} onCancel={() => setRecallModalVisible(false)} width={600} destroyOnClose>
        <Form form={recallForm} layout="vertical">
          <Form.Item name="batchNo" label="关联批次号" rules={[{ required: true, message: '请选择批次' }]}>
            <Select options={batchOptions} placeholder="选择需要召回的批次" />
          </Form.Item>
          <Form.Item name="title" label="通知标题" rules={[{ required: true, message: '请输入通知标题' }]} initialValue={selectedBatchForRecall ? `【紧急召回】批次${selectedBatchForRecall}电池质量问题通知` : ''}>
            <Input placeholder="请输入通知标题" />
          </Form.Item>
          <Form.Item name="content" label="通知内容" rules={[{ required: true, message: '请输入通知内容' }]} initialValue="尊敬的用户：经检测，您所使用的电池存在质量隐患，请尽快到就近换电站进行更换，给您带来不便敬请谅解。">
            <Input.TextArea rows={5} placeholder="请输入详细的召回通知内容" />
          </Form.Item>
          <Text type="secondary">发送后系统将自动推送给该批次涉及的所有站点和车主。</Text>
        </Form>
      </Modal>

      <Modal
        title={selectedTask ? `召回任务详情：${selectedTask.batchNo}` : ''}
        open={taskDetailVisible}
        onCancel={() => { setTaskDetailVisible(false); setSelectedTask(null); }}
        footer={[
          <Button key="close" onClick={() => { setTaskDetailVisible(false); setSelectedTask(null); }}>关闭</Button>,
          selectedTask && selectedTask.overallStatus !== 'completed' && (
            <Button key="done" type="primary" icon={<CheckCircleOutlined />} onClick={() => { markRecallTaskCompleted(selectedTask.id); message.success('已手动标记任务完成'); setTaskDetailVisible(false); }}>
              手动标记完成
            </Button>
          )
        ]}
        width={900}
        destroyOnClose
      >
        {selectedTask && (() => {
          const task = recallTasks.find((t) => t.id === selectedTask.id) || selectedTask;
          const stationDone = task.stations.filter((s) => s.status === 'recycled').length;
          const ownerDone = task.owners.filter((o) => o.status === 'processed').length;
          const stationTotal = task.stations.length;
          const ownerTotal = task.owners.length;
          const allTotal = stationTotal + ownerTotal;
          const allDone = stationDone + ownerDone;
          const allPct = allTotal > 0 ? Math.round((allDone / allTotal) * 100) : 0;
          return (
            <div>
              <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
                <Descriptions.Item label="任务编号"><Text code>{task.id}</Text></Descriptions.Item>
                <Descriptions.Item label="创建时间">{task.createdAt}</Descriptions.Item>
                <Descriptions.Item label="关联批次"><Tag color="red">{task.batchNo}</Tag></Descriptions.Item>
                <Descriptions.Item label="生产厂商">{task.manufacturer}</Descriptions.Item>
                <Descriptions.Item label="任务状态"><Tag color={overallStatusMap[task.overallStatus].color}>{overallStatusMap[task.overallStatus].text}</Tag></Descriptions.Item>
                <Descriptions.Item label="备注">{task.remark || '-'}</Descriptions.Item>
              </Descriptions>

              <Card size="small" style={{ marginBottom: 16 }}>
                <Row gutter={16}>
                  <Col xs={24} sm={8}>
                    <div style={{ textAlign: 'center' }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>站点回收进度</Text>
                      <Progress percent={stationTotal > 0 ? Math.round((stationDone / stationTotal) * 100) : 0} status={stationDone === stationTotal ? 'success' : 'active'} />
                      <div>{stationDone} / {stationTotal}</div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div style={{ textAlign: 'center' }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>车主处理进度</Text>
                      <Progress percent={ownerTotal > 0 ? Math.round((ownerDone / ownerTotal) * 100) : 0} status={ownerDone === ownerTotal ? 'success' : 'active'} />
                      <div>{ownerDone} / {ownerTotal}</div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div style={{ textAlign: 'center' }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>总完成进度</Text>
                      <Progress percent={allPct} status={allPct === 100 ? 'success' : 'active'} strokeColor={allPct === 100 ? '#52c41a' : '#1677ff'} />
                      <div>{allDone} / {allTotal}</div>
                    </div>
                  </Col>
                </Row>
              </Card>

              <Divider orientation="left">站点召回明细（{stationTotal}）</Divider>
              {stationTotal === 0 ? (
                <Alert type="info" showIcon message="该批次暂未流向任何站点" />
              ) : (
                <Table
                  size="small" pagination={false} rowKey="stationId" dataSource={task.stations}
                  columns={[
                    { title: '站点名称', dataIndex: 'stationName', key: 'stationName', render: (v) => <Text strong>{v}</Text> },
                    { title: '地址', dataIndex: 'address', key: 'address' },
                    { title: '联系电话', dataIndex: 'phone', key: 'phone', width: 130 },
                    { title: '电池数', dataIndex: 'quantity', key: 'quantity', width: 90, render: (v) => <Tag color="blue">{v}块</Tag> },
                    {
                      title: '状态', key: 'status', width: 110,
                      render: (_: unknown, r: any, idx: number) => {
                        const st = stationStatusMap[r.status];
                        return <Tag icon={st.icon} color={st.color}>{st.text}</Tag>;
                      }
                    },
                    { title: '通知时间', dataIndex: 'notifiedAt', key: 'notifiedAt', width: 160, render: (v) => v || '-' },
                    { title: '回收时间', dataIndex: 'recycledAt', key: 'recycledAt', width: 160, render: (v) => v || '-' },
                    {
                      title: '操作', key: 'actions', width: 200,
                      render: (_: unknown, r: any, idx: number) => (
                        <Space size="small">
                          {r.status === 'pending' && (
                            <Button size="small" type="link" icon={<SendOutlined />} onClick={() => handleNotifyStation(task.id, idx)}>发送通知</Button>
                          )}
                          {r.status === 'notified' && (
                            <Button size="small" type="link" icon={<InboxOutlined />} onClick={() => handleRecycleStation(task.id, idx)}>标记回收</Button>
                          )}
                          {r.status === 'recycled' && <Text type="success"><CheckCircleOutlined /> 回收完成</Text>}
                        </Space>
                      )
                    }
                  ]}
                />
              )}

              <Divider orientation="left" style={{ marginTop: 24 }}>车主召回明细（{ownerTotal}）</Divider>
              {ownerTotal === 0 ? (
                <Alert type="info" showIcon message="该批次暂未流向任何车主" />
              ) : (
                <Table
                  size="small" pagination={false} rowKey="flowId" dataSource={task.owners}
                  columns={[
                    { title: '车主姓名', dataIndex: 'ownerName', key: 'ownerName', render: (v) => <Text strong>{v}</Text> },
                    { title: '联系电话', dataIndex: 'phone', key: 'phone', width: 130 },
                    { title: '流向日期', dataIndex: 'flowDate', key: 'flowDate', width: 110 },
                    {
                      title: '状态', key: 'status', width: 110,
                      render: (_: unknown, r: any) => {
                        const st = ownerStatusMap[r.status];
                        return <Tag icon={st.icon} color={st.color}>{st.text}</Tag>;
                      }
                    },
                    { title: '通知时间', dataIndex: 'notifiedAt', key: 'notifiedAt', width: 160, render: (v) => v || '-' },
                    { title: '处理时间', dataIndex: 'processedAt', key: 'processedAt', width: 160, render: (v) => v || '-' },
                    {
                      title: '操作', key: 'actions', width: 200,
                      render: (_: unknown, r: any, idx: number) => (
                        <Space size="small">
                          {r.status === 'pending' && (
                            <Button size="small" type="link" icon={<SendOutlined />} onClick={() => handleNotifyOwner(task.id, idx)}>发送短信</Button>
                          )}
                          {r.status === 'notified' && (
                            <Button size="small" type="link" icon={<CheckSquareOutlined />} onClick={() => handleProcessOwner(task.id, idx)}>标记处理</Button>
                          )}
                          {r.status === 'processed' && <Text type="success"><CheckCircleOutlined /> 处理完成</Text>}
                        </Space>
                      )
                    }
                  ]}
                />
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

// ===== helper components =====
const EyeOutlinedDummy: React.FC = () => <span>👁</span>;
const Statistic = ({ label, value, suffix, valueStyle }: { label: string; value: number | string; suffix?: string; valueStyle?: React.CSSProperties }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: 22, fontWeight: 700, color: '#1677ff', ...valueStyle }}>{value}{suffix && <span style={{ fontSize: 12, color: '#999', fontWeight: 400, marginLeft: 4 }}>{suffix}</span>}</div>
    <div style={{ fontSize: 12, color: '#999' }}>{label}</div>
  </div>
);

export default FlowRecallPage;
