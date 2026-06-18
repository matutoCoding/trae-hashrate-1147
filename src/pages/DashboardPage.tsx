import React from 'react';
import { Row, Col, Card, List, Tag, Progress, Alert, Space } from 'antd';
import { BatteryFullOutlined, SwapOutlined, WarningOutlined, FileTextOutlined, RiseOutlined } from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import dayjs from 'dayjs';

const DashboardPage: React.FC = () => {
  const batteryBatches = useAppStore((s) => s.batteryBatches);
  const batteryFlows = useAppStore((s) => s.batteryFlows);
  const bills = useAppStore((s) => s.bills);
  const swapRecords = useAppStore((s) => s.swapRecords);
  const owners = useAppStore((s) => s.owners);
  const getMonthlySwapCount = useAppStore((s) => s.getMonthlySwapCount);
  const getNextTierInfo = useAppStore((s) => s.getNextTierInfo);

  const currentMonth = dayjs().format('YYYY-MM');
  const warningBatches = batteryBatches.filter((b) => b.status === 'warning');
  const normalBatches = batteryBatches.filter((b) => b.status === 'normal');
  const recalledBatches = batteryBatches.filter((b) => b.status === 'recalled');
  const unpaidBills = bills.filter((b) => b.status === 'unpaid');
  const totalRevenue = bills.filter((b) => b.status === 'paid').reduce((sum, b) => sum + b.totalAmount, 0);

  const topOwners = [...owners]
    .map((o) => ({
      ...o,
      count: getMonthlySwapCount(o.id, currentMonth)
    }))
    .filter((o) => o.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <div>
      {warningBatches.length > 0 && (
        <Alert
          message={`质量预警：有 ${warningBatches.length} 个电池批次存在质量隐患，请及时处理`}
          description={warningBatches.map((b) => b.batchNo).join('、')}
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
          icon={<WarningOutlined />}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <div className="stat-card">
              <BatteryFullOutlined style={{ fontSize: 36, color: '#1677ff' }} />
              <div className="stat-value" style={{ marginTop: 12 }}>{batteryBatches.length}</div>
              <div className="stat-label">电池批次总数</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <div className="stat-card">
              <SwapOutlined style={{ fontSize: 36, color: '#52c41a' }} />
              <div className="stat-value" style={{ marginTop: 12, color: '#52c41a' }}>{swapRecords.length}</div>
              <div className="stat-label">累计换电次数</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <div className="stat-card">
              <FileTextOutlined style={{ fontSize: 36, color: '#faad14' }} />
              <div className="stat-value" style={{ marginTop: 12, color: '#faad14' }}>{bills.length}</div>
              <div className="stat-label">账单总数（待付 {unpaidBills.length}）</div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <div className="stat-card">
              <RiseOutlined style={{ fontSize: 36, color: '#722ed1' }} />
              <div className="stat-value" style={{ marginTop: 12, color: '#722ed1' }}>¥{totalRevenue.toFixed(2)}</div>
              <div className="stat-label">已结算收入</div>
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col xs={24} lg={12}>
          <Card title="电池批次状态分布" size="small">
            <Space size="middle" wrap>
              <Tag color="green" style={{ padding: '8px 16px', fontSize: 14 }}>
                正常批次：{normalBatches.length}
              </Tag>
              <Tag color="orange" style={{ padding: '8px 16px', fontSize: 14 }}>
                隐患批次：{warningBatches.length}
              </Tag>
              <Tag color="red" style={{ padding: '8px 16px', fontSize: 14 }}>
                已召回：{recalledBatches.length}
              </Tag>
            </Space>
            <List
              style={{ marginTop: 16 }}
              size="small"
              dataSource={batteryBatches.slice(0, 5)}
              renderItem={(batch) => (
                <List.Item>
                  <Space>
                    <span>{batch.batchNo}</span>
                    <Tag color={batch.status === 'normal' ? 'green' : batch.status === 'warning' ? 'orange' : 'red'}>
                      {batch.status === 'normal' ? '正常' : batch.status === 'warning' ? '隐患' : '已召回'}
                    </Tag>
                    <span style={{ color: '#999' }}>{batch.manufacturer} · {batch.quantity}块</span>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="本月换电活跃度 TOP5" size="small">
            {topOwners.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#999', padding: 20 }}>暂无换电记录</div>
            ) : (
              topOwners.map((owner) => {
                const tierInfo = getNextTierInfo(owner.count);
                const nextTierThreshold = tierInfo?.nextTier ? tierInfo.nextTier.minTimes - 1 : (tierInfo?.currentTier?.maxTimes || owner.count);
                const percent = Math.min((owner.count / nextTierThreshold) * 100, 100);
                return (
                  <div key={owner.id} style={{ marginBottom: 16 }}>
                    <div className="tier-progress">
                      <div className="tier-label">
                        <span><strong>{owner.name}</strong>（{owner.carPlate}）</span>
                        <span>
                          {owner.count} 次
                          {tierInfo?.nextTier && (
                            <Tag color="blue" style={{ marginLeft: 8 }}>
                              再换 {tierInfo.remainingToNext} 次享更低单价
                            </Tag>
                          )}
                        </span>
                      </div>
                      <Progress percent={percent} showInfo={false} size="small" />
                      <div style={{ fontSize: 12, color: '#999' }}>
                        当前档位：{tierInfo?.currentTier?.tierName || '无数据'}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
        <Col xs={24} lg={12}>
          <Card title="最近流向记录" size="small">
            <List
              size="small"
              dataSource={[...batteryFlows].reverse().slice(0, 6)}
              renderItem={(flow) => (
                <List.Item>
                  <Space>
                    <span style={{ color: '#999' }}>{flow.flowDate}</span>
                    <span>{flow.batchNo}</span>
                    <Tag color={flow.type === 'station' ? 'blue' : 'green'}>
                      {flow.type === 'station' ? '→站点' : '→车主'}
                    </Tag>
                    <span className={flow.type === 'station' ? 'flow-station' : 'flow-owner'}>
                      {flow.targetName}
                    </span>
                    <span style={{ color: '#666' }}>×{flow.quantity}</span>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="待处理账单" size="small">
            <List
              size="small"
              dataSource={unpaidBills.slice(0, 6)}
              locale={{ emptyText: '暂无待付账单' }}
              renderItem={(bill) => (
                <List.Item>
                  <Space>
                    <span>{bill.monthKey}</span>
                    <strong>{bill.ownerName}</strong>
                    <span style={{ color: '#999' }}>{bill.ownerPhone}</span>
                    <span>{bill.totalTimes}次换电</span>
                    <Tag color="red" style={{ fontSize: 14 }}>¥{bill.totalAmount.toFixed(2)}</Tag>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
