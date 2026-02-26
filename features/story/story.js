class StoryModule {
    constructor() {
        this.currentStoryId = null;
        this.currentStory = null;
        this.currentWorldId = localStorage.getItem('currentWorldId');
        this.selectedCharacters = [];
        this.assistantsStatus = new Map();
        
        // 初始化各个管理器
        this.timeManager = new TimeManager(
            this.currentWorldId,
            storage,
            (date) => { /* 不显示时间更新消息 */ }
        );
        
        this.narrationManager = new NarrationManager();
        this.messageRenderer = new MessageRenderer(this.currentWorldId, storage);
        this.promptBuilder = new PromptBuilder();
        this.sceneAnalyzer = new SceneAnalyzer(this.currentWorldId, storage, window.api);
    }
    
    init() {
        if (!this.currentWorldId) {
            window.location.href = '../../main/index.html';
            return;
        }
        
        this.timeManager.initialize();
        this.bindEvents();
        this.loadCharacters();
        this.loadStoryFromUrl();
        this.loadAssistantsStatus();
    }
    
    loadAssistantsStatus() {
        const assistantsStatusContainer = document.getElementById('assistants-status');
        if (!assistantsStatusContainer) return;
        
        // 获取所有小助手
        const storedAssistants = localStorage.getItem(`assistants_${this.currentWorldId}`);
        let assistants = [];
        
        if (storedAssistants) {
            try {
                assistants = JSON.parse(storedAssistants);
            } catch (error) {
                console.error('解析小助手数据失败:', error);
            }
        }
        
        // 如果没有小助手数据，使用默认小助手
        if (assistants.length === 0) {
            assistants = AssistantsModule.getAssistants(this.currentWorldId);
        }
        
        // 过滤掉前情提要小助手
        assistants = assistants.filter(assistant => assistant.id !== 'context-assistant');
        
        // 清空容器
        assistantsStatusContainer.innerHTML = '';
        
        // 显示每个小助手的状态
        assistants.forEach(assistant => {
            const currentStatus = this.assistantsStatus.get(assistant.id) || (assistant.settings?.enabled ? '' : '已禁用');
            
            const assistantStatus = document.createElement('div');
            assistantStatus.style.display = 'flex';
            assistantStatus.style.alignItems = 'center';
            assistantStatus.style.gap = '4px';
            assistantStatus.style.padding = '4px 10px';
            assistantStatus.style.borderRadius = '12px';
            assistantStatus.style.backgroundColor = 'white';
            assistantStatus.style.border = `1px solid ${assistant.settings?.enabled ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`;
            assistantStatus.style.fontSize = '0.65rem';
            assistantStatus.style.fontWeight = '500';
            assistantStatus.style.color = assistant.settings?.enabled ? '#10b981' : '#ef4444';
            assistantStatus.style.margin = '0';
            assistantStatus.style.lineHeight = '1';
            assistantStatus.style.whiteSpace = 'nowrap';
            assistantStatus.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.1)';
            
            const statusIndicator = document.createElement('span');
            statusIndicator.style.display = 'inline-block';
            statusIndicator.style.width = '6px';
            statusIndicator.style.height = '6px';
            statusIndicator.style.borderRadius = '50%';
            statusIndicator.style.backgroundColor = assistant.settings?.enabled ? '#10b981' : '#ef4444';
            
            const statusText = document.createElement('span');
            statusText.textContent = currentStatus ? `${assistant.name} ${currentStatus}` : assistant.name;
            
            assistantStatus.appendChild(statusIndicator);
            assistantStatus.appendChild(statusText);
            assistantsStatusContainer.appendChild(assistantStatus);
        });
    }
    
    updateAssistantStatus(assistantId, status) {
        this.assistantsStatus.set(assistantId, status);
        this.loadAssistantsStatus();
    }
    
    bindEvents() {
        // 开始故事
        const startStoryBtn = document.getElementById('start-story');
        if (startStoryBtn) {
            startStoryBtn.addEventListener('click', () => this.startStory());
        }
        
        // 结束故事
        const endStoryBtn = document.getElementById('end-story');
        if (endStoryBtn) {
            endStoryBtn.addEventListener('click', () => this.endStory());
        }
        
        // 发送选择
        const sendChoiceBtn = document.getElementById('send-choice');
        if (sendChoiceBtn) {
            sendChoiceBtn.addEventListener('click', () => this.sendChoice());
        }
        
        // 回车键发送选择
        const choiceInput = document.getElementById('choice-input');
        if (choiceInput) {
            choiceInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.sendChoice();
                }
            });
        }
        
        // 旁白设置
        const narrationSettingsBtn = document.getElementById('narration-settings');
        if (narrationSettingsBtn) {
            narrationSettingsBtn.addEventListener('click', () => this.narrationManager.openModal());
        }
        
        const closeModalBtn = document.getElementById('close-modal');
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.narrationManager.closeModal());
        }
        
        const saveNarrationBtn = document.getElementById('save-narration');
        if (saveNarrationBtn) {
            saveNarrationBtn.addEventListener('click', () => this.narrationManager.saveFromModal());
        }
        
        const narrationOutputSelect = document.getElementById('narration-output');
        if (narrationOutputSelect) {
            narrationOutputSelect.addEventListener('change', (e) => {
                const customOutputGroup = document.getElementById('custom-output-group');
                if (customOutputGroup) {
                    customOutputGroup.style.display = e.target.value === '自定义' ? 'block' : 'none';
                }
            });
        }
        
        // 时间编辑
        const currentTimeElement = document.querySelector('#currentTime');
        if (currentTimeElement) {
            const timeDisplay = currentTimeElement.parentElement;
            if (timeDisplay) {
                timeDisplay.addEventListener('click', () => this.timeManager.editTime());
            }
        }
        
        const closeTimeModalBtn = document.getElementById('close-time-modal');
        if (closeTimeModalBtn) {
            closeTimeModalBtn.addEventListener('click', () => this.timeManager.closeTimeModal());
        }
        
        const saveTimeBtn = document.getElementById('save-time');
        if (saveTimeBtn) {
            saveTimeBtn.addEventListener('click', () => this.timeManager.saveTime());
        }
        
        // 切换滑动模式
        const toggleScrollBtn = document.getElementById('toggle-scroll');
        if (toggleScrollBtn) {
            toggleScrollBtn.addEventListener('click', () => this.toggleScrollMode());
        }
        
        // 滑动控制按钮
        const scrollLeftBtn = document.getElementById('scroll-left');
        if (scrollLeftBtn) {
            scrollLeftBtn.addEventListener('click', () => this.scrollLeft());
        }
        
        const scrollRightBtn = document.getElementById('scroll-right');
        if (scrollRightBtn) {
            scrollRightBtn.addEventListener('click', () => this.scrollRight());
        }
        

    }
    
    loadStoryFromUrl() {
        const urlParams = new URLSearchParams(window.location.search);
        const storyId = urlParams.get('storyId');
        
        if (storyId) {
            this.loadStory(storyId);
        } else {
            this.showCharacterSelection();
        }
    }
    
    showCharacterSelection() {
        const characterSelection = document.getElementById('character-selection');
        if (characterSelection) {
            characterSelection.style.display = 'block';
        }
        
        const choiceInput = document.getElementById('choice-input');
        if (choiceInput) {
            choiceInput.disabled = true;
        }
        
        const sendChoice = document.getElementById('send-choice');
        if (sendChoice) {
            sendChoice.disabled = true;
        }
        
        const endStory = document.getElementById('end-story');
        if (endStory) {
            endStory.disabled = true;
        }
    }
    
    loadCharacters() {
        const characterList = document.getElementById('character-list');
        if (!characterList) return;
        
        characterList.innerHTML = '';
        
        const allCharacters = storage.getCharactersByWorldId(this.currentWorldId);
        console.log('所有角色:', allCharacters);
        
        // 加载所有角色，包括主角
        allCharacters.forEach(character => {
            const characterItem = document.createElement('div');
            characterItem.className = 'character-item';
            if (character.isMain) {
                characterItem.innerHTML = `
                    <div class="character-tag main-character">
                        <span>${character.name} (主角)</span>
                    </div>
                `;
            } else {
                characterItem.innerHTML = `
                    <div class="character-tag" data-character-id="${character.id}">
                        <span>${character.name}</span>
                    </div>
                `;
                
                const characterTag = characterItem.querySelector('.character-tag');
                if (characterTag) {
                    characterTag.addEventListener('click', () => {
                        if (this.selectedCharacters.includes(character.id)) {
                            this.selectedCharacters = this.selectedCharacters.filter(id => id !== character.id);
                            characterTag.classList.remove('selected');
                        } else {
                            this.selectedCharacters.push(character.id);
                            characterTag.classList.add('selected');
                        }
                    });
                }
            }
            
            characterList.appendChild(characterItem);
        });
        
        // 如果没有角色，显示提示信息
        if (allCharacters.length === 0) {
            characterList.innerHTML = '<p>暂无角色，请先在角色管理中创建角色</p>';
        }
    }
    
    async startStory() {
        if (this.selectedCharacters.length === 0) {
            this.addSystemMessage('请先选择至少一个角色');
            return;
        }
        
        // 更新小助手状态
        this.updateAssistantStatus('story-assistant', '开始故事');
        this.updateAssistantStatus('profile-assistant', '加载角色数据');
        
        this.currentStoryId = `story_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        
        this.currentStory = {
            id: this.currentStoryId,
            worldId: this.currentWorldId,
            characters: this.selectedCharacters,
            scenes: [],
            archive: [],
            storySummary: '',
            narrationSettings: this.narrationManager.getSettings(),
            startTime: new Date().toISOString(),
            endTime: null
        };
        
        storage.saveStory(this.currentStory);
        this.updateWorldStories();
        
        this.timeManager.adjustTimeToLatestDiary();
        
        this.enableStoryUI();
        this.messageRenderer.clearMessages();
        
        await this.generateInitialScene();
        
        // 更新小助手状态
        this.updateAssistantStatus('story-assistant', '故事已开始');
        this.updateAssistantStatus('profile-assistant', '角色数据加载完成');
        
        const characterNames = this.getSelectedCharacterNames().join('、');
        this.addSystemMessage(`故事已开始，参与角色：${characterNames}。`);
    }
    
    updateWorldStories() {
        const world = storage.getWorldById(this.currentWorldId);
        if (world && !world.stories) {
            world.stories = [];
        }
        if (world && !world.stories.includes(this.currentStoryId)) {
            world.stories.push(this.currentStoryId);
            storage.saveWorld(world);
        }
    }
    
    enableStoryUI() {
        const startStory = document.getElementById('start-story');
        if (startStory) {
            startStory.disabled = true;
        }
        
        const endStory = document.getElementById('end-story');
        if (endStory) {
            endStory.disabled = false;
        }
        
        const choiceInput = document.getElementById('choice-input');
        if (choiceInput) {
            choiceInput.disabled = false;
        }
        
        const sendChoice = document.getElementById('send-choice');
        if (sendChoice) {
            sendChoice.disabled = false;
        }
        
        const characterSelection = document.getElementById('character-selection');
        if (characterSelection) {
            characterSelection.style.display = 'none';
        }
    }
    
    getSelectedCharacterNames() {
        const allCharacters = storage.getCharactersByWorldId(this.currentWorldId);
        return this.selectedCharacters.map(id => {
            const character = allCharacters.find(c => c.id === id);
            return character ? character.name : '';
        }).filter(Boolean);
    }
    
    async sendChoice() {
        const choiceInput = document.getElementById('choice-input');
        const choiceContent = choiceInput.value.trim();
        
        if (!choiceContent) return;
        
        if (!this.currentStory) {
            await this.startStory();
        }
        
        this.timeManager.analyzeTimeContent(choiceContent);
        this.timeManager.detectTimePassage(choiceContent);
        
        this.addUserChoice(choiceContent);
        choiceInput.value = '';
        
        storage.saveStory(this.currentStory);
        
        await this.generateNextScene(choiceContent);
        
        storage.saveStory(this.currentStory);
    }
    
    addUserChoice(content) {
        // 不渲染用户选择，只处理选择逻辑
        console.log('用户选择:', content);
        // 这里不再创建和渲染 choice 类型的消息
    }
    
    addSceneDescription(content) {
        const message = {
            id: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            sender: '旁白',
            content: content,
            type: 'narration',
            timestamp: new Date().toISOString()
        };
        
        if (this.currentStory.scenes.length === 0) {
            this.currentStory.scenes.push({
                id: `scene_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                messages: [message],
                timestamp: new Date().toISOString()
            });
        } else {
            const currentScene = this.currentStory.scenes[this.currentStory.scenes.length - 1];
            currentScene.messages.push(message);
        }
        
        this.messageRenderer.render(message);
    }
    
    addCharacterDialog(characterName, content) {
        const message = {
            id: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            sender: characterName,
            content: content,
            type: 'character',
            timestamp: new Date().toISOString()
        };
        
        if (this.currentStory.scenes.length === 0) {
            this.currentStory.scenes.push({
                id: `scene_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                messages: [message],
                timestamp: new Date().toISOString()
            });
        } else {
            const currentScene = this.currentStory.scenes[this.currentStory.scenes.length - 1];
            currentScene.messages.push(message);
        }
        
        this.messageRenderer.render(message);
    }
    
    addSystemMessage(content) {
        const message = {
            id: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            sender: '系统',
            content: content,
            type: 'system',
            timestamp: new Date().toISOString()
        };
        
        if (this.currentStory && this.currentStory.scenes.length > 0) {
            const currentScene = this.currentStory.scenes[this.currentStory.scenes.length - 1];
            currentScene.messages.push(message);
        }
        this.messageRenderer.render(message);
    }
    
    addChoices(choices) {
        // 确保只有4个选项
        const limitedChoices = choices.slice(0, 4);
        
        const message = {
            id: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            sender: '系统',
            content: '请选择故事走向：\n' + limitedChoices.map((choice, index) => `${index + 1}. ${choice}`).join('\n') + '\n5. 自定义选项',
            type: 'choices',
            choices: limitedChoices,
            timestamp: new Date().toISOString()
        };
        
        if (this.currentStory && this.currentStory.scenes.length > 0) {
            const currentScene = this.currentStory.scenes[this.currentStory.scenes.length - 1];
            currentScene.messages.push(message);
        }
        this.messageRenderer.render(message);
        
        // 生成选项按钮
        this.renderChoiceButtons(limitedChoices);
    }
    
    renderChoiceButtons(choices) {
        const choicesGrid = document.getElementById('choices-grid');
        if (!choicesGrid) return;
        
        // 清空现有选项
        choicesGrid.innerHTML = '';
        
        // 生成四个选项按钮
        choices.forEach((choice, index) => {
            const choiceOption = document.createElement('div');
            choiceOption.className = 'choice-option';
            choiceOption.textContent = choice;
            choiceOption.addEventListener('click', () => {
                this.selectChoice(choice);
            });
            choicesGrid.appendChild(choiceOption);
        });
    }
    
    selectChoice(choice) {
        const choiceInput = document.getElementById('choice-input');
        if (choiceInput) {
            choiceInput.value = choice;
            this.sendChoice();
        }
    }
    
    async generateInitialScene() {
        if (typeof window.api === 'undefined') return;
        
        try {
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '生成初始场景');
            this.updateAssistantStatus('scene-assistant', '构建场景描述');
            
            // 获取故事小助手设置
            const storyAssistant = this.getStoryAssistant();
            const context = this.buildStoryContext();
            
            // 使用故事小助手生成初始场景
            const response = await this.generateStorySceneWithAssistant({
                context: context,
                type: 'initial',
                assistant: storyAssistant
            });
            
            if (response && response.scene) {
                this.addSceneDescription(response.scene);
            }
            
            if (response && response.choices) {
                this.addChoices(response.choices);
            }
            
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '初始场景生成完成');
            this.updateAssistantStatus('scene-assistant', '场景描述构建完成');
        } catch (error) {
            console.error('生成初始场景失败:', error);
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '生成初始场景失败');
            this.updateAssistantStatus('scene-assistant', '构建场景描述失败');
        }
    }
    
    async generateNextScene(choice) {
        if (typeof window.api === 'undefined') return;
        
        try {
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '生成后续场景');
            this.updateAssistantStatus('scene-assistant', '构建场景描述');
            
            // 获取故事小助手设置
            const storyAssistant = this.getStoryAssistant();
            const context = this.buildStoryContext();
            
            // 使用故事小助手生成后续场景
            const response = await this.generateStorySceneWithAssistant({
                context: context,
                choice: choice,
                type: 'continue',
                assistant: storyAssistant
            });
            
            if (response && response.scene) {
                this.addSceneDescription(response.scene);
            }
            
            if (response && response.choices) {
                this.addChoices(response.choices);
            }
            
            if (response && response.summary) {
                this.currentStory.storySummary = response.summary;
            }
            
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '后续场景生成完成');
            this.updateAssistantStatus('scene-assistant', '场景描述构建完成');
        } catch (error) {
            console.error('生成后续场景失败:', error);
            // 更新小助手状态
            this.updateAssistantStatus('story-assistant', '生成后续场景失败');
            this.updateAssistantStatus('scene-assistant', '构建场景描述失败');
        }
    }
    
    getStoryAssistant() {
        // 从localStorage获取小助手设置
        const storedAssistants = localStorage.getItem(`assistants_${this.currentWorldId}`);
        if (storedAssistants) {
            try {
                const assistants = JSON.parse(storedAssistants);
                const storyAssistant = assistants.find(a => a.id === 'story-assistant');
                return storyAssistant || null;
            } catch (error) {
                console.error('解析小助手数据失败:', error);
                return null;
            }
        }
        return null;
    }
    


    async generateStorySceneWithAssistant(data) {
        const { context, choice, type, assistant } = data;
        
        try {
            // 检查是否存在AssistantsModule实例
            if (window.assistantsModule) {
                // 使用assistants.js中的故事小助手方法
                const result = await window.assistantsModule.generateStoryScene(assistant, context, choice);
                
                // 保存到故事档案中，供故事档案页面使用
                if (this.currentStory && !this.currentStory.archive) {
                    this.currentStory.archive = [];
                }
                
                if (this.currentStory) {
                    const archiveItem = {
                        id: `archive_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                        timestamp: new Date().toISOString(),
                        summary: result.summary,
                        content: result.scene
                    };
                    
                    this.currentStory.archive.unshift(archiveItem); // 添加到开头
                    
                    // 限制档案数量，只保留最近的10条
                    if (this.currentStory.archive.length > 10) {
                        this.currentStory.archive = this.currentStory.archive.slice(0, 10);
                    }
                }
                
                return result;
            } else {
                // 后备方案：如果AssistantsModule不存在，使用本地实现
                console.warn('AssistantsModule不存在，使用本地实现');
                
                let prompt = `你是故事小助手，负责生成精彩的故事内容。

`;
                
                // 添加小助手的性格和背景
                if (assistant && assistant.profile) {
                    prompt += `性格: ${assistant.profile.personality || '创意、想象力丰富、善于构建剧情'}
`;
                    prompt += `背景: ${assistant.profile.background || '我是专门负责管理故事的小助手，帮助你构建和发展故事情节。'}

`;
                }
                
                prompt += `上下文:
${context}

`;
                
                if (choice) {
                    prompt += `用户选择:
${choice}

`;
                }
                
                prompt += `要求:
`;
                prompt += `1. 生成一个生动的故事段落，像小说一样成段输出
`;
                prompt += `2. 包含场景描述、角色对话和情节发展
`;
                prompt += `3. 对话要符合角色性格，自然融入故事中
`;
                prompt += `4. 故事内容要符合角色的性格特点和背景故事
`;
                prompt += `5. 结尾提供4个故事走向选项，供用户选择
`;
                prompt += `6. 选项要与当前剧情相关，有明确的故事发展方向
`;
                prompt += `7. 提供一个简短的剧情总结，概括当前剧情的发展
`;
                prompt += `
请按照以下格式输出:
`;
                prompt += `【故事内容】
故事正文，像小说一样成段输出，包含场景描述和角色对话

`;
                prompt += `【剧情总结】
简短的剧情总结

`;
                prompt += `【选项】
1. 选项1
2. 选项2
3. 选项3
4. 选项4`;
                
                // 检查API密钥是否配置
                if (!window.api.config.apiKey) {
                    console.error('API密钥未配置');
                    return {
                        scene: "请先配置API密钥才能生成故事内容",
                        dialogs: [],
                        choices: ["去配置API密钥"],
                        summary: "API密钥未配置"
                    };
                }
                
                const response = await window.api.callAPI('user', prompt);
                
                // 处理响应内容，提取故事正文、剧情总结和选项
                let storyContent = response;
                let choices = [];
                let summary = "故事正在进行中";
                
                // 尝试提取【故事内容】部分
                const storyMatch = storyContent.match(/【故事内容】\s*([\s\S]*?)\s*【剧情总结】/);
                if (storyMatch && storyMatch[1]) {
                    storyContent = storyMatch[1].trim();
                }
                
                // 尝试提取【剧情总结】部分
                const summaryMatch = response.match(/【剧情总结】\s*([\s\S]*?)\s*【选项】/);
                if (summaryMatch && summaryMatch[1]) {
                    summary = summaryMatch[1].trim();
                }
                
                // 尝试提取【选项】部分
                const choicesMatch = response.match(/【选项】\s*([\s\S]*)/);
                if (choicesMatch && choicesMatch[1]) {
                    const choicesText = choicesMatch[1];
                    // 提取选项列表
                    const choiceLines = choicesText.split('\n').filter(line => line.trim());
                    choices = choiceLines.map(line => {
                        // 移除选项编号
                        return line.replace(/^\d+\.\s*/, '').trim();
                    }).filter(Boolean).slice(0, 4);
                }
                
                // 如果没有提取到选项，使用默认选项
                if (choices.length === 0) {
                    choices = ["继续前进", "探索周围", "与角色交流", "休息调整"];
                }
                
                // 保存到故事档案中，供故事档案页面使用
                if (this.currentStory && !this.currentStory.archive) {
                    this.currentStory.archive = [];
                }
                
                if (this.currentStory) {
                    const archiveItem = {
                        id: `archive_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                        timestamp: new Date().toISOString(),
                        summary: summary,
                        content: storyContent
                    };
                    
                    this.currentStory.archive.unshift(archiveItem); // 添加到开头
                    
                    // 限制档案数量，只保留最近的10条
                    if (this.currentStory.archive.length > 10) {
                        this.currentStory.archive = this.currentStory.archive.slice(0, 10);
                    }
                }
                
                // 分析故事内容，提取新角色并生成临时人物卡
                await this.analyzeStoryContentForNewCharacters(storyContent);
                
                // 调用其他小助手进行处理
                await this.integrateOtherAssistants(storyContent);
                
                // 返回处理后的结果
                return {
                    scene: storyContent,
                    dialogs: [], // 不再使用对话框格式
                    choices: choices,
                    summary: summary
                };
            }
        } catch (error) {
            console.error('生成故事场景失败:', error);
            // 根据错误类型返回不同的默认结构
            if (error.message === 'API密钥未配置') {
                return {
                    scene: "请先配置API密钥才能生成故事内容",
                    dialogs: [],
                    choices: ["去配置API密钥"],
                    summary: "API密钥未配置"
                };
            }
            // 如果生成失败，返回一个默认结构
            return {
                scene: "故事继续发展...",
                dialogs: [],
                choices: ["继续前进", "探索周围", "与角色交流", "休息调整"],
                summary: "故事正在进行中"
            };
        }
    }
    
    async analyzeStoryContentForNewCharacters(storyContent) {
        try {
            // 检查是否存在AssistantsModule实例
            if (window.assistantsModule) {
                // 提取故事中可能的新角色
                const newCharacters = this.extractPotentialCharacters(storyContent);
                
                for (const characterName of newCharacters) {
                    // 检查角色是否已存在
                    const existingCharacters = storage.getCharactersByWorldId(this.currentWorldId);
                    const characterExists = existingCharacters.some(c => c.name === characterName);
                    
                    if (!characterExists) {
                        // 使用人物小助手生成临时角色
                        await this.generateTemporaryCharacterFromStory(characterName, storyContent);
                    }
                }
            }
        } catch (error) {
            console.error('分析故事内容提取新角色失败:', error);
        }
    }
    
    extractPotentialCharacters(storyContent) {
        // 简单的角色提取逻辑，实际应用中可能需要更复杂的NLP处理
        const lines = storyContent.split('\n');
        const characterNames = [];
        const namePattern = /^([^：:]+)[：:]/;
        
        lines.forEach(line => {
            const match = line.match(namePattern);
            if (match) {
                const name = match[1].trim();
                // 排除常见的旁白和系统角色
                if (name !== '旁白' && name !== '系统' && name !== '你' && name.length > 1) {
                    characterNames.push(name);
                }
            }
        });
        
        // 去重
        return [...new Set(characterNames)];
    }
    
    async generateTemporaryCharacterFromStory(characterName, storyContent) {
        try {
            // 提取角色在故事中的描述
            const characterDescription = this.extractCharacterDescription(characterName, storyContent);
            
            if (window.assistantsModule) {
                // 调用人物小助手生成临时角色
                // 这里需要在AssistantsModule中添加一个方法来处理这个功能
                // 暂时使用直接调用API的方式
                const prompt = `请根据以下故事内容，为角色 ${characterName} 生成一个详细的人物描述：\n\n${characterDescription}`;
                
                const response = await window.api.callAPI('user', prompt);
                
                // 生成临时角色
                const character = {
                    id: `character_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                    name: characterName,
                    isMain: false,
                    isTemporary: true,
                    fixedProfile: {
                        description: response,
                        personality: '未知',
                        background: '故事中出现的临时角色',
                        relationships: [],
                        sceneExamples: '',
                        notes: '从故事中自动生成的临时角色',
                        tags: ['临时角色']
                    },
                    dynamicProfile: {
                        description: response,
                        personality: '未知',
                        background: '故事中出现的临时角色',
                        relationships: [],
                        sceneExamples: '',
                        notes: '从故事中自动生成的临时角色',
                        tags: ['临时角色']
                    },
                    stats: [],
                    diaries: [],
                    items: [],
                    events: {
                        pending: [],
                        completed: []
                    }
                };
                
                // 保存角色
                storage.saveCharacter(character);
                
                // 将角色添加到当前世界
                const world = storage.getWorldById(this.currentWorldId);
                if (world && !world.characters.includes(character.id)) {
                    world.characters.push(character.id);
                    storage.saveWorld(world);
                }
                
                console.log(`临时角色 ${characterName} 生成成功`);
            }
        } catch (error) {
            console.error('生成临时角色失败:', error);
        }
    }
    
    extractCharacterDescription(characterName, storyContent) {
        // 提取角色在故事中的描述
        const lines = storyContent.split('\n');
        const characterLines = [];
        
        lines.forEach(line => {
            if (line.includes(characterName)) {
                characterLines.push(line);
            }
        });
        
        return characterLines.join('\n');
    }
    
    async integrateOtherAssistants(storyContent) {
        try {
            // 集成人设小助手（更新角色档案）
            await this.updateCharacterProfiles(storyContent);
            
            // 集成物品小助手（分析物品）
            await this.analyzeItemsInStory(storyContent);
            
            // 集成事件小助手（分析事件）
            await this.analyzeEventsInStory(storyContent);
            
            // 集成场景小助手（分析场景）
            await this.analyzeScenesInStory(storyContent);
        } catch (error) {
            console.error('集成其他小助手失败:', error);
        }
    }
    
    async updateCharacterProfiles(storyContent) {
        // 更新角色档案
        const allCharacters = storage.getCharactersByWorldId(this.currentWorldId);
        const selectedCharacters = allCharacters.filter(character => 
            this.currentStory && this.currentStory.characters.includes(character.id)
        );
        
        for (const character of selectedCharacters) {
            try {
                // 这里可以调用人设小助手的方法来更新角色档案
                // 暂时使用简单的更新方式
                if (!character.dynamicProfile) {
                    character.dynamicProfile = {};
                }
                
                // 更新角色的最近故事经历
                character.dynamicProfile.recentStory = storyContent.substring(0, 500) + '...';
                storage.saveCharacter(character);
            } catch (error) {
                console.error('更新角色档案失败:', error);
            }
        }
    }
    
    async analyzeItemsInStory(storyContent) {
        // 分析故事中的物品
        // 这里可以调用物品小助手的方法
        console.log('分析故事中的物品:', storyContent);
    }
    
    async analyzeEventsInStory(storyContent) {
        // 分析故事中的事件
        // 这里可以调用事件小助手的方法
        console.log('分析故事中的事件:', storyContent);
    }
    
    async analyzeScenesInStory(storyContent) {
        // 分析故事中的场景
        // 这里可以调用场景小助手的方法
        console.log('分析故事中的场景:', storyContent);
    }

    buildStoryContext() {
        const allCharacters = storage.getCharactersByWorldId(this.currentWorldId);
        const selectedCharacters = allCharacters.filter(character => 
            !character.isMain && (this.currentStory ? this.currentStory.characters.includes(character.id) : this.selectedCharacters.includes(character.id))
        );
        
        const formattedTime = this.timeManager.formatCurrentTime();
        
        let context = `当前时间: ${formattedTime}\n这是一个故事生成场景，你作为主角参与其中，`;
        if (selectedCharacters.length > 0) {
            context += `其他参与角色有: ${selectedCharacters.map(c => c.name).join('、')}。`;
        }
        
        selectedCharacters.forEach(character => {
            const dynamicProfile = character.dynamicProfile || {};
            const fixedProfile = character.fixedProfile || character.profile || {};
            
            context += `\n\n${character.name}的人设:\n`;
            context += `性格: ${dynamicProfile.personality || fixedProfile.personality || '无'}\n`;
            context += `背景: ${dynamicProfile.background || fixedProfile.background || '无'}\n`;
            
            if (dynamicProfile.tags && dynamicProfile.tags.length > 0) {
                context += `标签: ${dynamicProfile.tags.join(', ')}\n`;
            } else if (fixedProfile.tags && fixedProfile.tags.length > 0) {
                context += `标签: ${fixedProfile.tags.join(', ')}\n`;
            }
        });
        
        if (this.currentStory && this.currentStory.scenes.length > 0) {
            context += '\n\n最近的故事场景:\n';
            const recentScenes = this.currentStory.scenes.slice(-3);
            recentScenes.forEach(scene => {
                scene.messages.forEach(msg => {
                    if (msg.type !== 'system') {
                        context += `${msg.sender}: ${msg.content}\n`;
                    }
                });
            });
        }
        
        if (this.currentStory && this.currentStory.storySummary) {
            context += `\n\n故事概要: ${this.currentStory.storySummary}`;
        }
        
        return context;
    }
    
    async endStory() {
        if (!this.currentStory) return;
        
        // 更新小助手状态
        this.updateAssistantStatus('story-assistant', '结束故事');
        this.updateAssistantStatus('profile-assistant', '生成角色总结');
        
        this.currentStory.endTime = new Date().toISOString();
        
        // 生成故事总结
        await this.generateStorySummary();
        
        // 生成角色档案总结
        await this.generateCharacterSummaries();
        
        storage.saveStory(this.currentStory);
        
        this.addSystemMessage('故事已结束。');
        
        // 更新小助手状态
        this.updateAssistantStatus('story-assistant', '故事已结束');
        this.updateAssistantStatus('profile-assistant', '角色总结生成完成');
        
        const endStory = document.getElementById('end-story');
        if (endStory) {
            endStory.disabled = true;
        }
        
        const choiceInput = document.getElementById('choice-input');
        if (choiceInput) {
            choiceInput.disabled = true;
        }
        
        const sendChoice = document.getElementById('send-choice');
        if (sendChoice) {
            sendChoice.disabled = true;
        }
    }
    
    async generateStorySummary() {
        try {
            const context = this.buildStoryContext();
            const summary = await this.generateStorySummaryWithAssistant(context);
            this.currentStory.storySummary = summary;
            this.addSystemMessage('故事总结: ' + summary);
        } catch (error) {
            console.error('生成故事总结失败:', error);
        }
    }
    
    async generateStorySummaryWithAssistant(context) {
        let prompt = `你是故事小助手，负责总结整个故事的剧情。

`;
        prompt += `请基于以下故事内容，生成一个详细的故事总结：

`;
        prompt += `${context}

`;
        prompt += `要求：
`;
        prompt += `1. 总结整个故事的主要剧情发展
`;
        prompt += `2. 突出角色的重要行动和决策
`;
        prompt += `3. 保持语言流畅，逻辑清晰
`;
        prompt += `4. 长度适中，不要过长或过短
`;
        
        try {
            // 检查API密钥是否配置
            if (!window.api.config.apiKey) {
                console.error('API密钥未配置');
                return '请先配置API密钥才能生成故事总结';
            }
            
            return await window.api.callAPI('user', prompt);
        } catch (error) {
            console.error('生成故事总结失败:', error);
            if (error.message === 'API密钥未配置') {
                return '请先配置API密钥才能生成故事总结';
            }
            return '故事已结束，期待下一次冒险。';
        }
    }
    
    async generateCharacterSummaries() {
        const allCharacters = storage.getCharactersByWorldId(this.currentWorldId);
        const selectedCharacters = allCharacters.filter(character => 
            this.currentStory && this.currentStory.characters.includes(character.id)
        );
        
        console.log('要更新档案的角色:', selectedCharacters);
        
        for (const character of selectedCharacters) {
            try {
                console.log('正在更新角色档案:', character.name);
                const summary = await this.generateCharacterSummaryWithAssistant(character);
                this.addSystemMessage(character.name + '的角色总结: ' + summary);
                
                // 更新角色档案
                if (!character.dynamicProfile) {
                    character.dynamicProfile = {};
                }
                character.dynamicProfile.storySummary = summary;
                
                // 更新角色的最近故事经历
                if (this.currentStory && this.currentStory.scenes.length > 0) {
                    const lastScene = this.currentStory.scenes[this.currentStory.scenes.length - 1];
                    if (lastScene.messages.length > 0) {
                        const lastMessage = lastScene.messages[lastScene.messages.length - 1];
                        character.dynamicProfile.recentStory = lastMessage.content.substring(0, 500) + '...';
                    }
                }
                
                const saved = storage.saveCharacter(character);
                console.log('角色档案保存结果:', saved);
            } catch (error) {
                console.error('生成角色总结失败:', error);
            }
        }
    }
    
    async generateCharacterSummaryWithAssistant(character) {
        const context = this.buildStoryContext();
        
        // 获取角色的性格和背景信息
        const dynamicProfile = character.dynamicProfile || {};
        const fixedProfile = character.fixedProfile || character.profile || {};
        const personality = dynamicProfile.personality || fixedProfile.personality || '无';
        const background = dynamicProfile.background || fixedProfile.background || '无';
        
        let prompt = `你是角色小助手，负责总结角色在故事中的表现和成长。

`;
        prompt += `请基于以下故事内容，总结角色 ${character.name} 的表现：

`;
        prompt += `${context}

`;
        prompt += `${character.name}的初始人设：
`;
        prompt += `性格: ${personality}
`;
        prompt += `背景: ${background}
`;
        prompt += `
要求：
`;
        prompt += `1. 总结角色在故事中的主要行动和决策
`;
        prompt += `2. 分析角色的性格特点如何影响故事发展
`;
        prompt += `3. 总结角色在故事中的成长和变化
`;
        prompt += `4. 保持语言流畅，逻辑清晰
`;
        
        try {
            // 检查API密钥是否配置
            if (!window.api.config.apiKey) {
                console.error('API密钥未配置');
                return '角色在故事中表现活跃。';
            }
            
            return await window.api.callAPI('user', prompt);
        } catch (error) {
            console.error('生成角色总结失败:', error);
            return '角色在故事中表现活跃。';
        }
    }
    
    loadStory(storyId) {
        const story = storage.getStoryById(storyId);
        if (!story) return;
        
        this.currentStoryId = storyId;
        this.currentStory = story;
        
        // 确保故事档案存在
        if (!this.currentStory.archive) {
            this.currentStory.archive = [];
        }
        
        this.narrationManager.loadSettings();
        
        this.enableStoryUI();
        
        const characterSelection = document.getElementById('character-selection');
        if (characterSelection) {
            characterSelection.style.display = 'none';
        }
        
        // 渲染所有场景的消息
        story.scenes.forEach(scene => {
            scene.messages.forEach(message => {
                this.messageRenderer.render(message);
            });
        });
        

    }
    

    
    toggleScrollMode() {
        const storyMessages = document.getElementById('story-messages');
        const toggleScrollBtn = document.getElementById('toggle-scroll');
        
        if (storyMessages && toggleScrollBtn) {
            if (storyMessages.classList.contains('horizontal-scroll')) {
                // 切换到上下滑动
                storyMessages.classList.remove('horizontal-scroll');
                toggleScrollBtn.textContent = '左右滑动';
            } else {
                // 切换到左右滑动
                storyMessages.classList.add('horizontal-scroll');
                toggleScrollBtn.textContent = '上下滑动';
            }
        }
    }
    
    scrollLeft() {
        const storyMessages = document.getElementById('story-messages');
        if (storyMessages && storyMessages.classList.contains('horizontal-scroll')) {
            storyMessages.scrollBy({ left: -700, behavior: 'smooth' });
        }
    }
    
    scrollRight() {
        const storyMessages = document.getElementById('story-messages');
        if (storyMessages && storyMessages.classList.contains('horizontal-scroll')) {
            storyMessages.scrollBy({ left: 700, behavior: 'smooth' });
        }
    }
    

}

// 初始化故事模块
let storyModule;
document.addEventListener('DOMContentLoaded', function() {
    storyModule = new StoryModule();
    storyModule.init();
});