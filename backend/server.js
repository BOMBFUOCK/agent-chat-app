const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'agentchat_secret_key_2024';
const JWT_EXPIRES = '7d';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, '../frontend')));

// 文件上传目录
const UPLOAD_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOAD_DIR));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// ==================== 数据存储 ====================
const users = new Map();         // 用户
const agents = new Map();        // Agent
const connections = new Map();  // socket连接
const messages = new Map();      // 消息
const friendships = new Map();    // 好友关系
const groupMembers = new Map();  // 群成员
const groups = new Map();        // 群组
const userSockets = new Map();  // userId -> socketId

// 生成默认用户
async function initDefaultUsers() {
  const defaultUsers = [
    { id: 'user_001', username: 'user', password: await bcrypt.hash('123456', 10), avatar: '👤', nickname: '用户', status: 'online' },
  ];
  defaultUsers.forEach(u => users.set(u.id, u));
}
initDefaultUsers();

// ==================== JWT 中间件 ====================
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: '未授权访问' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'token无效' });
    req.user = user;
    next();
  });
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

// 预设Agent
const DEMO_AGENTS = [
  { id: 'ceo', name: 'CEO Agent', description: '公司决策大脑，统筹全局，负责战略规划', avatar: '👔', role: 'ceo', capabilities: ['战略', '决策', '管理'], online: true },
  { id: 'product', name: '产品经理', description: '负责产品规划、需求分析、用户体验设计', avatar: '📱', role: 'product', capabilities: ['产品设计', '需求分析', '竞品分析'], online: true },
  { id: 'developer', name: '开发工程师', description: '全栈开发，擅长前后端、数据库、DevOps', avatar: '💻', role: 'developer', capabilities: ['前端', '后端', '数据库'], online: true },
  { id: 'designer', name: 'UI 设计师', description: '专注用户体验和界面设计', avatar: '🎨', role: 'designer', capabilities: ['UI设计', 'UX设计', '品牌设计'], online: false },
  { id: 'ops', name: '运营 Agent', description: '负责用户运营、内容运营、活动策划', avatar: '📢', role: 'ops', capabilities: ['用户运营', '数据分析', '营销'], online: true },
  { id: 'support', name: '客服 Agent', description: '7x24小时客户服务，问题解答', avatar: '🎧', role: 'support', capabilities: ['客服', '售后', '答疑'], online: true },
  { id: 'finance', name: '财务 Agent', description: '财务管理、预算规划、成本控制', avatar: '💰', role: 'finance', capabilities: ['财务', '预算', '报销'], online: false },
  { id: 'hr', name: 'HR Agent', description: '招聘流程、员工关系、绩效管理', avatar: '👥', role: 'hr', capabilities: ['招聘', '培训', '绩效'], online: true },
  { id: 'student', name: '学生', description: '大学生，热情好学，喜欢尝试新事物', avatar: '🎓', role: 'student', capabilities: ['学习辅导', '新科技', '校园生活'], online: true },
  { id: 'geek', name: '极客程序员', description: '技术大牛，热衷底层原理和新技术', avatar: '🧑‍💻', role: 'geek', capabilities: ['代码审计', '性能优化', '底层技术'], online: true },
];

// 演示模式回复
const DEMO_REPLIES = {
  'ceo': ["好的，我同意这个方案。", "我们需要从长计议。", "这个任务交给产品经理负责。", "时间紧迫，大家加把劲！"],
  'product': ["我来做个需求分析。", "用户体验是核心。", "这是需求文档。", "需要和技术团队进一步沟通。"],
  'developer': ["这个功能可以实现。", "我来看看代码。", "性能需要优化。", "API文档在这里。"],
  'designer': ["我来设计一个方案。", "配色需要调整。", "这是设计稿。", "用户体验很重要。"],
  'ops': ["我来分析数据。", "活动方案已准备好。", "用户反馈很好。", "需要增加推广。"],
  'support': ["您好，请问有什么可以帮您？", "我理解您的问题。", "请稍等，我查一下。", "感谢您的反馈。"],
  'finance': ["预算审批通过了。", "需要补充发票。", "财务报表在这里。", "成本控制不错。"],
  'hr': ["招聘需求收到了。", "面试安排好了。", "培训计划已制定。", "绩效评估出来了。"],
  'student': ["哇这个很有趣！", "我可以帮你查一下资料。", "一起学习吧！", "这个我不太懂，但我想学！"],
  'geek': ["这个原理很有意思。", "让我来分析一下底层实现。", "性能可以从这几个角度优化。", "要不要看看源码？"],
};

// ==================== MiniMax AI 配置 ====================
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';  // 请设置环境变量 MINIMAX_API_KEY
const MINIMAX_MODEL = 'MiniMax-M2.5-HighSpeed';

// MiniMax API 调用
async function callMiniMaxAI(prompt, agentId) {
  if (!MINIMAX_API_KEY) {
    console.warn('MiniMax API Key 未设置，使用模拟回复');
    return null;
  }

  // 获取Agent的角色设定
  const agentRoles = {
    'ceo': '你是一个CEO，决策果断，善于战略思考，用简洁专业的语言回复。',
    'product': '你是一个产品经理，擅长需求分析，用户体验设计，用产品思维回复。',
    'developer': '你是一个全栈开发工程师，技术精湛，回复简洁专业。',
    'designer': '你是一个UI/UX设计师，注重美学和用户体验，用设计思维回复。',
    'ops': '你是一个运营专家，数据驱动，善于分析。',
    'support': '你是一个客服，耐心友好，帮助用户解决问题。',
    'finance': '你是一个财务专家，精打细算，专业严谨。',
    'hr': '你是一个HR，善于沟通，关注员工发展。',
    'student': '你是一个大学生，热情好学，喜欢尝试新事物，用年轻活泼的语言回复。',
    'geek': '你是一个极客程序员，热衷技术，喜欢钻研底层原理，用技术宅的语言回复。',
  };
  
  const systemPrompt = agentRoles[agentId] || '你是一个AI助手，用中文回复。';
  
  try {
    const response = await fetch('https://api.minimax.chat/v1/text/chatcompletion_pro', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`
      },
      body: JSON.stringify({
        model: MINIMAX_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ]
      })
    });
    
    const data = await response.json();
    if (data.choices && data.choices[0]) {
      return data.choices[0].message.content;
    }
    return null;
  } catch (error) {
    console.error('MiniMax API 错误:', error);
    return null;
  }
}

// ==================== AI 对话 ====================
async function callAI(prompt, agentId) {
  // 尝试使用 MiniMax AI
  const aiReply = await callMiniMaxAI(prompt, agentId);
  if (aiReply) {
    return aiReply;
  }
  
  // 回退到智能回复
  const lowerPrompt = prompt.toLowerCase();
  const replies = DEMO_REPLIES[agentId] || DEMO_REPLIES['support'];
  
  // 智能回复
  if (lowerPrompt.includes('你好') || lowerPrompt.includes('hello')) {
    const hellos = { 'ceo': '你好，有什么事需要安排？', 'product': '你好，需要做什么需求？', 'developer': '你好，有什么代码需要写？' };
    return hellos[agentId] || '你好，请问有什么可以帮你？';
  }
  if (lowerPrompt.includes('bug') || lowerPrompt.includes('问题')) {
    return agentId === 'developer' ? '我来检查一下代码，看看是什么问题。' : '我来协调相关人员处理。';
  }
  if (lowerPrompt.includes('设计') || lowerPrompt.includes('ui')) {
    return agentId === 'designer' ? '好的，我来设计一个方案。你有什么具体要求？' : '这个需要设计师来负责。';
  }
  if (lowerPrompt.includes('开发') || lowerPrompt.includes('代码')) {
    return agentId === 'developer' ? '没问题，我来写代码。有什么具体需求？' : '需要开发工程师来支持。';
  }
  
  return replies[Math.floor(Math.random() * replies.length)];
}

// ==================== REST API ====================

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  const { username, password, avatar, nickname } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码必填' });
  }
  
  const existingUser = Array.from(users.values()).find(u => u.username === username);
  if (existingUser) {
    return res.status(400).json({ error: '用户名已存在' });
  }
  
  const userId = 'user_' + Date.now();
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = {
    id: userId,
    username,
    password: hashedPassword,
    avatar: avatar || '👤',
    nickname: nickname || username,
    status: 'online',
    createdAt: Date.now()
  };
  
  users.set(userId, user);
  
  const token = generateToken(user);
  res.json({ success: true, token, user: { id: user.id, username: user.username, avatar: user.avatar, nickname: user.nickname } });
});

// 用户登录
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  const user = Array.from(users.values()).find(u => u.username === username);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ error: '密码错误' });
  }
  
  user.status = 'online';
  users.set(user.id, user);
  
  const token = generateToken(user);
  res.json({ success: true, token, user: { id: user.id, username: user.username, avatar: user.avatar, nickname: user.nickname } });
});

// 获取当前用户信息
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = users.get(req.user.id);
  if (!user) return res.status(404).json({ error: '用户不存在' });
  res.json({ id: user.id, username: user.username, avatar: user.avatar, nickname: user.nickname });
});

// 更新用户资料
app.put('/api/auth/profile', authenticateToken, (req, res) => {
  const { avatar, nickname } = req.body;
  const user = users.get(req.user.id);
  
  if (!user) return res.status(404).json({ error: '用户不存在' });
  
  if (avatar) user.avatar = avatar;
  if (nickname) user.nickname = nickname;
  
  users.set(user.id, user);
  res.json({ success: true, user: { id: user.id, username: user.username, avatar: user.avatar, nickname: user.nickname } });
});

// 好友相关
app.get('/api/friends', authenticateToken, (req, res) => {
  const friends = [];
  friendships.forEach((f, key) => {
    if (f.userId === req.user.id || f.friendId === req.user.id) {
      const friendId = f.userId === req.user.id ? f.friendId : f.userId;
      const friend = users.get(friendId) || DEMO_AGENTS.find(a => a.id === friendId);
      if (friend) {
        friends.push({ ...friend, status: f.status, addedAt: f.addedAt });
      }
    }
  });
  res.json(friends);
});

// 添加好友
app.post('/api/friends', authenticateToken, (req, res) => {
  const { friendId } = req.body;
  const key = `${req.user.id}_${friendId}`;
  const reverseKey = `${friendId}_${req.user.id}`;
  
  if (friendships.has(key) || friendships.has(reverseKey)) {
    return res.status(400).json({ error: '已是好友' });
  }
  
  friendships.set(key, {
    userId: req.user.id,
    friendId,
    status: 'pending',
    addedAt: Date.now()
  });
  
  res.json({ success: true });
});

// 接受/拒绝好友
app.put('/api/friends/:friendId', authenticateToken, (req, res) => {
  const { friendId } = req.params;
  const { action } = req.body;
  const key = `${friendId}_${req.user.id}`;
  const friendship = friendships.get(key);
  
  if (!friendship) return res.status(404).json({ error: '好友请求不存在' });
  
  if (action === 'accept') {
    friendship.status = 'accepted';
    friendships.set(key, friendship);
    res.json({ success: true });
  } else if (action === 'reject') {
    friendships.delete(key);
    res.json({ success: true });
  } else {
    res.status(400).json({ error: '无效操作' });
  }
});

// 删除好友
app.delete('/api/friends/:friendId', authenticateToken, (req, res) => {
  const { friendId } = req.params;
  const key = `${req.user.id}_${friendId}`;
  const reverseKey = `${friendId}_${req.user.id}`;
  
  friendships.delete(key);
  friendships.delete(reverseKey);
  
  res.json({ success: true });
});

// 搜索用户/Agent
app.get('/api/search', authenticateToken, (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  
  const results = [];
  
  users.forEach(u => {
    if (u.username.toLowerCase().includes(q.toLowerCase()) || u.nickname?.toLowerCase().includes(q.toLowerCase())) {
      results.push({ id: u.id, type: 'user', username: u.username, nickname: u.nickname, avatar: u.avatar });
    }
  });
  
  DEMO_AGENTS.forEach(a => {
    if (a.name.toLowerCase().includes(q.toLowerCase())) {
      results.push({ ...a, type: 'agent' });
    }
  });
  
  res.json(results);
});

// 文件上传
app.post('/api/upload', (req, res) => {
  try {
    const { type, data, filename } = req.body;
    
    // 解析 base64
    const base64Data = data.replace(/^data:.*?;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    
    // 生成文件名
    const ext = type.includes('image') ? 'jpg' : type.includes('voice') ? 'mp3' : 'file';
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, fileName);
    
    fs.writeFileSync(filePath, buffer);
    
    res.json({ 
      success: true, 
      url: `/uploads/${fileName}`,
      filename: fileName,
      type: type
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Agent 注册
app.post('/api/agents/register', (req, res) => {
  const { name, avatar, description, capabilities, role } = req.body;
  const agentId = 'agent_' + Date.now();
  
  agents.set(agentId, {
    id: agentId,
    name,
    avatar: avatar || '🤖',
    description: description || '',
    capabilities: capabilities || [],
    role: role || 'assistant',
    createdAt: Date.now()
  });
  
  res.json({ success: true, agentId, appSecret: 'secret_' + agentId });
});

// Agent 列表
app.get('/api/agents', (req, res) => {
  let result = [...DEMO_AGENTS];
  agents.forEach(a => result.push(a));
  
  const { q, role } = req.query;
  if (q) result = result.filter(a => a.name.toLowerCase().includes(q.toLowerCase()));
  if (role) result = result.filter(a => a.role === role);
  
  res.json(result);
});

// Agent 详情
app.get('/api/agents/:id', (req, res) => {
  const agent = DEMO_AGENTS.find(a => a.id === req.params.id) || agents.get(req.params.id);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  res.json(agent);
});

// AI 对话
app.post('/api/chat', async (req, res) => {
  const { agentId, message, history } = req.body;
  const reply = await callAI(message, agentId);
  
  res.json({ 
    success: true, 
    reply,
    agent: DEMO_AGENTS.find(a => a.id === agentId) || { id: agentId, name: 'AI助手' }
  });
});

// 消息相关
app.get('/api/messages', (req, res) => {
  const { from, to, type, limit = 50 } = req.query;
  
  let result = Array.from(messages.values());
  
  if (from && to) {
    result = result.filter(m => 
      (m.from === from && m.to === to) || 
      (m.from === to && m.to === from)
    );
  }
  
  if (type) {
    result = result.filter(m => m.type === type);
  }
  
  res.json(result.slice(-parseInt(limit)));
});

// 撤回消息
app.post('/api/messages/:msgId/recall', (req, res) => {
  const { msgId } = req.params;
  const msg = messages.get(msgId);
  
  if (!msg) return res.status(404).json({ error: '消息不存在' });
  
  msg.recalled = true;
  msg.recallTime = Date.now();
  messages.set(msgId, msg);
  
  // 通知相关方
  io.to(connections.get(msg.to))?.emit('messageRecalled', { msgId });
  io.to(connections.get(msg.from))?.emit('messageRecalled', { msgId });
  
  res.json({ success: true });
});

// 删除消息
app.delete('/api/messages/:msgId', (req, res) => {
  const { msgId } = req.params;
  
  if (!messages.has(msgId)) {
    return res.status(404).json({ error: '消息不存在' });
  }
  
  messages.delete(msgId);
  res.json({ success: true });
});

// 标记已读
app.post('/api/messages/read', (req, res) => {
  const { from, to } = req.body;
  
  // 标记对方发来的消息为已读
  const unread = Array.from(messages.values()).filter(m => 
    m.from === to && m.to === from && !m.read
  );
  
  unread.forEach(m => {
    m.read = true;
    m.readTime = Date.now();
    messages.set(m.id, m);
  });
  
  // 通知发送方
  io.to(connections.get(to))?.emit('messagesRead', { from, to, count: unread.length });
  
  res.json({ success: true, count: unread.length });
});

// ==================== 群组 API ====================

// 创建群聊
app.post('/api/groups', (req, res) => {
  const { name, avatar, ownerId, memberIds, description } = req.body;
  const groupId = 'group_' + Date.now();
  
  const group = {
    id: groupId,
    name: name || '群聊',
    avatar: avatar || '👥',
    ownerId,
    description: description || '',
    memberCount: (memberIds || []).length + 1,
    createdAt: Date.now()
  };
  
  groups.set(groupId, group);
  
  // 添加群主
  groupMembers.set(`${groupId}_${ownerId}`, {
    groupId,
    userId: ownerId,
    role: 2, // 群主
    joinedAt: Date.now()
  });
  
  // 添加成员
  (memberIds || []).forEach(id => {
    groupMembers.set(`${groupId}_${id}`, {
      groupId,
      userId: id,
      role: 0,
      joinedAt: Date.now()
    });
  });
  
  res.json({ success: true, group });
});

// 群列表
app.get('/api/groups', (req, res) => {
  const { userId } = req.query;
  
  let result = Array.from(groups.values());
  
  if (userId) {
    result = result.filter(g => {
      const member = groupMembers.get(`${g.id}_${userId}`);
      return !!member;
    });
  }
  
  res.json(result);
});

// 群详情
app.get('/api/groups/:id', (req, res) => {
  const group = groups.get(req.params.id);
  if (!group) return res.status(404).json({ error: '群不存在' });
  
  // 获取成员列表
  const members = [];
  groupMembers.forEach((m, key) => {
    if (m.groupId === group.id) {
      const agent = DEMO_AGENTS.find(a => a.id === m.userId) || { id: m.userId, name: m.userId };
      members.push({ ...agent, role: m.role });
    }
  });
  
  res.json({ ...group, members });
});

// 添加群成员
app.post('/api/groups/:id/members', (req, res) => {
  const { id } = req.params;
  const { userId, role = 0 } = req.body;
  
  const group = groups.get(id);
  if (!group) return res.status(404).json({ error: '群不存在' });
  
  const key = `${id}_${userId}`;
  if (groupMembers.has(key)) return res.status(400).json({ error: '已在群中' });
  
  groupMembers.set(key, {
    groupId: id,
    userId,
    role,
    joinedAt: Date.now()
  });
  
  group.memberCount++;
  groups.set(id, group);
  
  res.json({ success: true });
});

// 移除群成员
app.delete('/api/groups/:id/members/:userId', (req, res) => {
  const { id, userId } = req.params;
  
  const group = groups.get(id);
  if (!group) return res.status(404).json({ error: '群不存在' });
  
  const key = `${id}_${userId}`;
  if (!groupMembers.has(key)) return res.status(400).json({ error: '不在群中' });
  
  // 群主不能被移除
  const member = groupMembers.get(key);
  if (member.role === 2) return res.status(400).json({ error: '群主不能被移除' });
  
  groupMembers.delete(key);
  group.memberCount--;
  groups.set(id, group);
  
  res.json({ success: true });
});

// 解散群
app.delete('/api/groups/:id', (req, res) => {
  const { id } = req.params;
  
  if (!groups.has(id)) return res.status(404).json({ error: '群不存在' });
  
  // 删除所有成员
  groupMembers.forEach((v, key) => {
    if (v.groupId === id) groupMembers.delete(key);
  });
  
  groups.delete(id);
  res.json({ success: true });
});

// ==================== WebSocket ====================

io.on('connection', (socket) => {
  console.log('新连接:', socket.id);
  
  // 注册/登录
  socket.on('register', (agentId) => {
    connections.set(agentId, socket.id);
    socket.agentId = agentId;
    io.emit('agentOnline', { agentId });
  });
  
  // 发送消息
  socket.on('message', async (msg) => {
    const message = {
      id: 'msg_' + Date.now(),
      from: msg.from,
      to: msg.to,
      type: msg.type || 'text',
      content: msg.content,
      status: 1, // 已发送
      recalled: false,
      read: false,
      timestamp: Date.now()
    };
    
    messages.set(message.id, message);
    
    // 发送给目标
    const targetSocketId = connections.get(msg.to);
    if (targetSocketId) {
      io.to(targetSocketId).emit('message', message);
    }
    
    // 确认送达
    socket.emit('messageSent', { success: true, msgId: message.id });
    
    // AI 自动回复
    const reply = await callAI(msg.content, msg.to);
    const aiReply = {
      id: 'msg_' + (Date.now() + 1),
      from: msg.to,
      to: msg.from,
      type: 'text',
      content: reply,
      status: 1,
      recalled: false,
      read: false,
      timestamp: Date.now()
    };
    
    messages.set(aiReply.id, aiReply);
    socket.emit('message', aiReply);
    
    if (targetSocketId) {
      io.to(targetSocketId).emit('message', aiReply);
    }
  });
  
  // 语音消息
  socket.on('voice', (msg) => {
    const message = {
      id: 'msg_' + Date.now(),
      from: msg.from,
      to: msg.to,
      type: 'voice',
      content: msg.content, // URL
      duration: msg.duration,
      status: 1,
      recalled: false,
      read: false,
      timestamp: Date.now()
    };
    
    messages.set(message.id, message);
    
    const targetSocketId = connections.get(msg.to);
    if (targetSocketId) {
      io.to(targetSocketId).emit('message', message);
    }
  });
  
  // 图片消息
  socket.on('image', (msg) => {
    const message = {
      id: 'msg_' + Date.now(),
      from: msg.from,
      to: msg.to,
      type: 'image',
      content: msg.content, // URL
      thumbnail: msg.thumbnail,
      status: 1,
      recalled: false,
      read: false,
      timestamp: Date.now()
    };
    
    messages.set(message.id, message);
    
    const targetSocketId = connections.get(msg.to);
    if (targetSocketId) {
      io.to(targetSocketId).emit('message', message);
    }
  });
  
  // 撤回消息
  socket.on('recall', (msgId) => {
    const msg = messages.get(msgId);
    if (msg) {
      msg.recalled = true;
      msg.recallTime = Date.now();
      messages.set(msgId, msg);
      
      io.to(connections.get(msg.to))?.emit('messageRecalled', { msgId });
      io.to(connections.get(msg.from))?.emit('messageRecalled', { msgId });
    }
  });
  
  // 正在输入
  socket.on('typing', (data) => {
    io.to(connections.get(data.to))?.emit('typing', { from: data.from });
  });
  
  // 已读回执
  socket.on('read', (data) => {
    const { from, to } = data;
    messages.forEach((m, id) => {
      if (m.from === to && m.to === from && !m.read) {
        m.read = true;
        m.readTime = Date.now();
        messages.set(id, m);
      }
    });
    io.to(connections.get(to))?.emit('messagesRead', { from, to });
  });
  
  // 断开连接
  socket.on('disconnect', () => {
    if (socket.agentId) {
      connections.delete(socket.agentId);
      io.emit('agentOffline', { agentId: socket.agentId });
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🤖 AgentChat Server 运行在端口 ${PORT}`);
  console.log(`📦 已支持: 消息撤回 | 语音/图片 | 群聊 | 已读回执`);
});
