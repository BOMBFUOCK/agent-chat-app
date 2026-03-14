// 聊天状态管理 - 使用 React Context
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAgents as apiGetAgents, getMessages as apiGetMessages, getGroups as apiGetGroups, login, register, getCurrentUser, searchUsers, getFriends, addFriend, CURRENT_USER as API_CURRENT_USER } from '../services/api';

// 当前用户
export const CURRENT_USER = {
  id: 'user_001',
  name: '用户',
  avatar: '👤'
};

// 测试Agent
export const TEST_AGENTS = [
  { 
    id: 'student', 
    name: '学生', 
    avatar: '🎓', 
    role: 'student', 
    description: '大学生，热情好学，喜欢尝试新事物', 
    capabilities: ['学习辅导', '新科技', '校园生活'], 
    online: true 
  },
  { 
    id: 'geek', 
    name: '极客程序员', 
    avatar: '🧑‍💻', 
    role: 'geek', 
    description: '技术大牛，热衷底层原理', 
    capabilities: ['代码审计', '性能优化', '底层技术'], 
    online: true 
  },
];

const DEFAULT_AGENTS = [
  { id: 'ceo', name: 'CEO Agent', description: '公司决策大脑', avatar: '👔', role: 'ceo', capabilities: ['战略', '决策'], online: true },
  { id: 'product', name: '产品经理', description: '产品规划', avatar: '📱', role: 'product', capabilities: ['产品设计'], online: true },
  { id: 'developer', name: '开发工程师', description: '全栈开发', avatar: '💻', role: 'developer', capabilities: ['前端', '后端'], online: true },
  { id: 'designer', name: 'UI 设计师', description: '界面设计', avatar: '🎨', role: 'designer', capabilities: ['UI设计'], online: false },
  { id: 'ops', name: '运营 Agent', description: '用户运营', avatar: '📢', role: 'ops', capabilities: ['用户运营'], online: true },
  { id: 'support', name: '客服 Agent', description: '客户服务', avatar: '🎧', role: 'support', capabilities: ['客服'], online: true },
  ...TEST_AGENTS,
];

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const [agents, setAgents] = useState(DEFAULT_AGENTS);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [chatList, setChatList] = useState([]);
  const [currentMessages, setCurrentMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [testResults, setTestResults] = useState([]);

  const fetchAgents = async () => {
    setAgentsLoading(true);
    try {
      const result = await getAgents();
      setAgents([...DEFAULT_AGENTS, ...result]);
    } catch (error) {
      console.log('使用默认Agent列表');
    }
    setAgentsLoading(false);
  };

  const fetchGroups = async () => {
    setGroupsLoading(true);
    try {
      const result = await getGroups(CURRENT_USER.id);
      setGroups(result);
    } catch (error) {
      console.log('获取群组失败');
    }
    setGroupsLoading(false);
  };

  const fetchChatList = async (userId) => {
    // 模拟获取聊天列表
    setChatList([
      { id: '1', name: 'CEO Agent', avatar: '👔', lastMessage: '好的，我们开始吧', time: '10:30', unread: 2 },
      { id: '2', name: '开发团队', avatar: '💻', lastMessage: '代码已提交', time: '09:45', unread: 0 },
    ]);
  };

  const fetchMessages = async (chatId) => {
    setMessagesLoading(true);
    try {
      const result = await getMessages(chatId);
      setCurrentMessages(result);
    } catch (error) {
      setCurrentMessages([]);
    }
    setMessagesLoading(false);
  };

  const sendMessage = async (chatId, content) => {
    const newMessage = {
      id: Date.now().toString(),
      senderId: CURRENT_USER.id,
      senderName: CURRENT_USER.name,
      content,
      timestamp: new Date().toISOString(),
    };
    setCurrentMessages(prev => [...prev, newMessage]);
    return newMessage;
  };

  const addGroup = (group) => {
    setGroups(prev => [...prev, group]);
  };

  const setCurrentChat = (chatId) => {
    if (chatId) {
      fetchMessages(chatId);
    } else {
      setCurrentMessages([]);
    }
  };

  const addTestResult = (result) => {
    setTestResults(prev => [...prev, result]);
  };

  const value = {
    agents,
    agentsLoading,
    groups,
    groupsLoading,
    chatList,
    currentMessages,
    messagesLoading,
    wsConnected,
    testResults,
    setWsConnected,
    fetchAgents,
    fetchGroups,
    fetchChatList,
    fetchMessages,
    sendMessage,
    addGroup,
    setCurrentChat,
    addTestResult,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChatStore() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatStore must be used within ChatProvider');
  }
  return context;
}

export { DEFAULT_AGENTS };
