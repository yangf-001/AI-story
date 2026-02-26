class MessageRenderer {
    constructor(worldId, storage) {
        this.worldId = worldId;
        this.storage = storage;
        this.currentSceneId = null;
        this.sceneMessages = [];
    }
    
    render(message) {
        const storyMessages = document.getElementById('story-messages');
        if (!storyMessages) return;
        
        console.log('渲染消息:', message);
        
        // 检查是否是新场景的开始
        if (message.type === 'narration') {
            // 保存当前场景的消息
            if (this.sceneMessages.length > 0) {
                this.renderSceneAsCard(this.sceneMessages);
            }
            // 开始新场景
            this.currentSceneId = `scene_${Date.now()}`;
            this.sceneMessages = [message];
        } else if (message.type === 'character') {
            // 只添加角色对话到当前场景，不添加用户选择
            this.sceneMessages.push(message);
        } else if (message.type === 'system') {
            // 系统消息单独渲染
            const messageElement = this.createMessageElement(message);
            storyMessages.appendChild(messageElement);
            this.scrollToBottom(storyMessages);
        }
    }
    
    renderSceneAsCard(messages) {
        const storyMessages = document.getElementById('story-messages');
        if (!storyMessages || messages.length === 0) return;
        
        console.log('渲染场景卡片:', messages);
        
        const cardElement = document.createElement('div');
        cardElement.className = 'message scene-card';
        
        let cardContent = '';
        messages.forEach(message => {
            switch (message.type) {
                case 'character':
                    cardContent += this.renderCharacterMessageAsHtml(message);
                    break;
                case 'narration':
                    cardContent += this.renderNarrationMessageAsHtml(message);
                    break;
                // 移除 choice 类型消息的渲染
            }
        });
        
        console.log('卡片内容:', cardContent);
        cardElement.innerHTML = cardContent;
        storyMessages.appendChild(cardElement);
        this.scrollToBottom(storyMessages);
    }
    
    createMessageElement(message) {
        const messageElement = document.createElement('div');
        messageElement.className = `message message-${message.type}`;
        
        switch (message.type) {
            case 'character':
                this.renderCharacterMessage(messageElement, message);
                break;
            case 'system':
                this.renderSystemMessage(messageElement, message);
                break;
            case 'narration':
                this.renderNarrationMessage(messageElement, message);
                break;
            case 'choice':
                this.renderChoiceMessage(messageElement, message);
                break;
            case 'choices':
                this.renderChoicesMessage(messageElement, message);
                break;
            default:
                this.renderDefaultMessage(messageElement, message);
        }
        
        return messageElement;
    }
    
    renderCharacterMessage(element, message) {
        const isMainCharacter = this.isMainCharacter(message.sender);
        const alignmentClass = isMainCharacter ? 'message-content-right' : 'message-content-left';
        const bgColor = isMainCharacter ? 'var(--secondary-color)' : 'var(--bg-color)';
        const textColor = isMainCharacter ? 'white' : 'var(--text-color)';
        
        element.innerHTML = `
            <div class="message-content ${alignmentClass}">
                <div class="message-sender">${message.sender}：</div>
                <div class="message-bubble" style="background-color: ${bgColor}; color: ${textColor};">
                    ${this.escapeHtml(message.content)}
                </div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;
    }
    
    renderSystemMessage(element, message) {
        element.innerHTML = `
            <div class="message-content message-content-center">
                <div class="system-message">${this.escapeHtml(message.content)}</div>
            </div>
        `;
    }
    
    renderNarrationMessage(element, message) {
        element.innerHTML = `
            <div class="message-content message-content-center">
                <div class="narration-message">${this.escapeHtml(message.content)}</div>
            </div>
        `;
    }
    
    renderChoiceMessage(element, message) {
        element.innerHTML = `
            <div class="message-content message-content-right">
                <div class="message-sender">${message.sender}的选择：</div>
                <div class="message-bubble" style="background-color: var(--primary-light); color: var(--primary-color);">
                    ${this.escapeHtml(message.content)}
                </div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;
    }
    
    renderChoicesMessage(element, message) {
        element.innerHTML = `
            <div class="message-content message-content-center">
                <div class="choices-message">${this.escapeHtml(message.content)}</div>
            </div>
        `;
    }
    
    renderDefaultMessage(element, message) {
        element.innerHTML = `
            <div class="message-content">
                <div class="message-sender">${message.sender}：</div>
                <div class="message-bubble">${this.escapeHtml(message.content)}</div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;
    }
    
    renderCharacterMessageAsHtml(message) {
        const isMainCharacter = this.isMainCharacter(message.sender);
        const alignmentClass = isMainCharacter ? 'message-content-right' : 'message-content-left';
        const bgColor = isMainCharacter ? 'var(--secondary-color)' : 'var(--bg-color)';
        const textColor = isMainCharacter ? 'white' : 'var(--text-color)';
        
        return `
            <div class="message-content ${alignmentClass}">
                <div class="message-sender">${message.sender}：</div>
                <div class="message-bubble" style="background-color: ${bgColor}; color: ${textColor};">
                    ${this.escapeHtml(message.content)}
                </div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;
    }
    
    renderNarrationMessageAsHtml(message) {
        return `
            <div class="message-content message-content-center">
                <div class="narration-message">${this.escapeHtml(message.content)}</div>
            </div>
        `;
    }
    
    renderChoiceMessageAsHtml(message) {
        return `
            <div class="message-content message-content-right">
                <div class="message-sender">${message.sender}的选择：</div>
                <div class="message-bubble" style="background-color: var(--primary-light); color: var(--primary-color);">
                    ${this.escapeHtml(message.content)}
                </div>
                <div class="message-time">${this.formatTime(message.timestamp)}</div>
            </div>
        `;
    }
    
    isMainCharacter(senderName) {
        const allCharacters = this.storage.getCharactersByWorldId(this.worldId);
        const mainCharacter = allCharacters.find(c => c.isMain);
        return senderName === (mainCharacter ? mainCharacter.name : '用户');
    }
    
    formatTime(timestamp) {
        return new Date(timestamp).toLocaleTimeString();
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    scrollToBottom(element) {
        element.scrollTop = element.scrollHeight;
    }
    
    clearMessages() {
        const storyMessages = document.getElementById('story-messages');
        if (storyMessages) {
            storyMessages.innerHTML = '';
        }
        // 清空场景相关变量
        this.currentSceneId = null;
        this.sceneMessages = [];
    }
    
    renderMessages(messages) {
        this.clearMessages();
        
        messages.forEach(message => {
            // 只渲染故事相关的消息：角色对话和旁白
            if (message.type === 'character' || message.type === 'narration' || message.type === 'choice') {
                this.render(message);
            }
        });
        
        // 渲染最后一个场景
        if (this.sceneMessages.length > 0) {
            this.renderSceneAsCard(this.sceneMessages);
        }
    }
}