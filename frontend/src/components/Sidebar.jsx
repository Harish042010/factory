import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Server, Activity, MonitorPlay, BarChart3, Wrench, ShieldAlert, Zap, MessageSquare, FileText, Settings } from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Machines', path: '/machines', icon: Server },
    { name: 'Predictive Maintenance', path: '/predictive', icon: Activity },
    { name: 'Digital Twin', path: '/twin', icon: MonitorPlay },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Maintenance', path: '/maintenance', icon: Wrench },
    { name: 'Worker Safety', path: '/safety', icon: ShieldAlert },
    { name: 'Energy & Sustainability', path: '/energy', icon: Zap },
    { name: 'FactoryMind Copilot', path: '/copilot', icon: MessageSquare },
    { name: 'Reports', path: '/reports', icon: FileText },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h2>FactoryMind AI</h2>
        <span className="brand-subtitle">From Machine to Intelligence</span>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
