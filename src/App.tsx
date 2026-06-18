import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Button, Popconfirm, Space, Tooltip, Tag, Statistic } from 'antd';
import {
  BatteryFullOutlined,
  SwapOutlined,
  ThunderboltOutlined,
  FileTextOutlined,
  DashboardOutlined,
  ReloadOutlined,
  SaveOutlined
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import BatteryBatchPage from './pages/BatteryBatchPage';
import FlowRecallPage from './pages/FlowRecallPage';
import TieredPricingPage from './pages/TieredPricingPage';
import BillPage from './pages/BillPage';
import DashboardPage from './pages/DashboardPage';
import { useAppStore } from './store/useAppStore';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

type MenuItem = Required<MenuProps>['items'][number];

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const regenerateAllBills = useAppStore((s) => s.regenerateAllBills);
  const resetToMockData = useAppStore((s) => s.resetToMockData);

  useEffect(() => {
    regenerateAllBills();
  }, [regenerateAllBills]);

  const menuItems: MenuItem[] = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '数据总览' },
    { key: '/batches', icon: <BatteryFullOutlined />, label: '电池批次管理' },
    { key: '/flow-recall', icon: <SwapOutlined />, label: '流向召回' },
    { key: '/pricing', icon: <ThunderboltOutlined />, label: '阶梯计费' },
    { key: '/bills', icon: <FileTextOutlined />, label: '账单管理' }
  ];

  return (
    <Layout className="app-container">
      <Sider theme="dark" width={220}>
        <div style={{ padding: '20px 16px', borderBottom: '1px solid #333' }}>
          <Title level={4} style={{ color: '#fff', margin: 0, textAlign: 'center' }}>
            <BatteryFullOutlined style={{ marginRight: 8 }} />
            电池调度系统
          </Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ height: '100%', borderRight: 0, marginTop: 8 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <Title level={4} style={{ margin: 0 }}>
            {menuItems.find((m) => (m as any).key === location.pathname)?.label as React.ReactNode || '换电站电池调度系统'}
          </Title>
          <Space>
            <Tooltip title="所有数据会自动保存到浏览器本地存储，刷新页面不会丢失">
              <Tag color="green" icon={<SaveOutlined />} style={{ padding: '4px 12px', margin: 0 }}>
                数据已本地持久化
              </Tag>
            </Tooltip>
            <Popconfirm
              title="确定要重置为示例数据吗？"
              description="所有本地录入的批次、流向、召回、档位、账单和支付状态都会被清空，恢复为初始演示数据。"
              okText="确定重置"
              cancelText="取消"
              okButtonProps={{ danger: true }}
              onConfirm={() => {
                resetToMockData();
                navigate('/dashboard');
              }}
            >
              <Button danger icon={<ReloadOutlined />}>
                重置示例数据
              </Button>
            </Popconfirm>
          </Space>
        </Header>
        <Content style={{ margin: '24px', background: '#fff', borderRadius: 8, padding: 24, minHeight: 'calc(100vh - 112px)' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/batches" element={<BatteryBatchPage />} />
            <Route path="/flow-recall" element={<FlowRecallPage />} />
            <Route path="/pricing" element={<TieredPricingPage />} />
            <Route path="/bills" element={<BillPage />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;
