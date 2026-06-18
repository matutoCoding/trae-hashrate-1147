import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography } from 'antd';
import {
  BatteryFullOutlined,
  SwapOutlined,
  ThunderboltOutlined,
  FileTextOutlined,
  DashboardOutlined
} from '@ant-design/icons';
import BatteryBatchPage from './pages/BatteryBatchPage';
import FlowRecallPage from './pages/FlowRecallPage';
import TieredPricingPage from './pages/TieredPricingPage';
import BillPage from './pages/BillPage';
import DashboardPage from './pages/DashboardPage';
import { useAppStore } from './store/useAppStore';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const regenerateAllBills = useAppStore((s) => s.regenerateAllBills);

  useEffect(() => {
    regenerateAllBills();
  }, [regenerateAllBills]);

  const menuItems = [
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
        <Header style={{ background: '#fff', padding: '0 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <Title level={4} style={{ margin: '16px 0' }}>
            {menuItems.find((m) => m.key === location.pathname)?.label || '换电站电池调度系统'}
          </Title>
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
