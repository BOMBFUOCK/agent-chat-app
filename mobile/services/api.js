// API服务 - 连接到 localhost:3001
const API_BASE = 'http://192.168.0.113:3001';
const WS_URL = 'http://192.168.0.113:3001';

let authToken = null;
let currentUser = null;

export const CURRENT_USER = {
  id: 'user_001',
  name: '我',
  avatar: '👤'
};

export function setAuthToken(token) {
  authToken = token;
}

export function setCurrentUser(user) {
  currentUser = user;
  if (user) {
    CURRENT_USER.id = user.id;
    CURRENT_USER.name = user.nickname || user.username;
    CURRENT_USER.avatar = user.avatar;
  }
}

function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

// 用户登录
export async function login(username, password) {
  try {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();
    if (data.success) {
      setAuthToken(data.token);
      setCurrentUser(data.user);
    }
    return data;
  } catch (error) {
    console.error('登录失败:', error);
    return { success: false, error: error.message };
  }
}

// 用户注册
export async function register(username, password, nickname, avatar) {
  try {
    const response = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, nickname, avatar })
    });
    const data = await response.json();
    if (data.success) {
      setAuthToken(data.token);
      setCurrentUser(data.user);
    }
    return data;
  } catch (error) {
    console.error('注册失败:', error);
    return { success: false, error: error.message };
  }
}

// 获取当前用户信息
export async function getCurrentUser() {
  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      headers: getHeaders()
    });
    const user = await response.json();
    setCurrentUser(user);
    return user;
  } catch (error) {
    console.error('获取用户信息失败:', error);
    return null;
  }
}

// 搜索用户/Agent
export async function searchUsers(query) {
  try {
    const params = new URLSearchParams({ q: query });
    const response = await fetch(`${API_BASE}/api/search?${params}`, {
      headers: getHeaders()
    });
    return await response.json();
  } catch (error) {
    console.error('搜索失败:', error);
    return [];
  }
}

// 获取好友列表
export async function getFriends() {
  try {
    const response = await fetch(`${API_BASE}/api/friends`, {
      headers: getHeaders()
    });
    return await response.json();
  } catch (error) {
    console.error('获取好友列表失败:', error);
    return [];
  }
}

// 添加好友
export async function addFriend(friendId) {
  try {
    const response = await fetch(`${API_BASE}/api/friends`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ friendId })
    });
    return await response.json();
  } catch (error) {
    console.error('添加好友失败:', error);
    return { success: false, error: error.message };
  }
}

// 获取Agent列表
export async function getAgents(query = '', role = '') {
  try {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (role) params.append('role', role);
    
    const response = await fetch(`${API_BASE}/api/agents?${params}`);
    return await response.json();
  } catch (error) {
    console.error('获取Agent列表失败:', error);
    return [];
  }
}

// 获取Agent详情
export async function getAgentDetail(agentId) {
  try {
    const response = await fetch(`${API_BASE}/api/agents/${agentId}`);
    return await response.json();
  } catch (error) {
    console.error('获取Agent详情失败:', error);
    return null;
  }
}

// 获取消息历史
export async function getMessages(from, to, limit = 50) {
  try {
    const params = new URLSearchParams({ from, to, limit: String(limit) });
    const response = await fetch(`${API_BASE}/api/messages?${params}`);
    return await response.json();
  } catch (error) {
    console.error('获取消息失败:', error);
    return [];
  }
}

// 发送消息
export async function sendMessage(message) {
  try {
    const response = await fetch(`${API_BASE}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message)
    });
    return await response.json();
  } catch (error) {
    console.error('发送消息失败:', error);
    return { success: false, error: error.message };
  }
}

// 创建群聊
export async function createGroup(name, memberIds) {
  try {
    const response = await fetch(`${API_BASE}/api/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        ownerId: CURRENT_USER.id,
        memberIds
      })
    });
    return await response.json();
  } catch (error) {
    console.error('创建群聊失败:', error);
    return { success: false, error: error.message };
  }
}

// 获取群聊列表
export async function getGroups(userId) {
  try {
    const params = new URLSearchParams({ userId });
    const response = await fetch(`${API_BASE}/api/groups?${params}`);
    return await response.json();
  } catch (error) {
    console.error('获取群聊列表失败:', error);
    return [];
  }
}

// 获取群聊详情
export async function getGroupDetail(groupId) {
  try {
    const response = await fetch(`${API_BASE}/api/groups/${groupId}`);
    return await response.json();
  } catch (error) {
    console.error('获取群聊详情失败:', error);
    return null;
  }
}

// 上传文件
export async function uploadFile(type, base64Data, filename) {
  try {
    const response = await fetch(`${API_BASE}/api/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data: base64Data, filename })
    });
    return await response.json();
  } catch (error) {
    console.error('上传文件失败:', error);
    return { success: false, error: error.message };
  }
}

// 获取上传的文件URL
export function getFileUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path}`;
}

// WebSocket连接
export function createWebSocketConnection(onMessage, onConnect, onDisconnect) {
  const ws = new WebSocket(WS_URL);
  
  ws.onopen = () => {
    console.log('WebSocket connected');
    onConnect && onConnect();
  };
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage && onMessage(data);
    } catch (error) {
      console.error('WebSocket消息解析失败:', error);
    }
  };
  
  ws.onclose = () => {
    console.log('WebSocket disconnected');
    onDisconnect && onDisconnect();
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket错误:', error);
  };
  
  return ws;
}
