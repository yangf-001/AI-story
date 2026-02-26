document.addEventListener('DOMContentLoaded', function() {
    const backBtn = document.getElementById('back-btn');
    const saveBtn = document.getElementById('save-btn');
    const storiesEditor = document.getElementById('stories-editor');
    const addStoryBtn = document.getElementById('add-story-btn');

    let stories = [];

    // 初始化页面
    initPage();

    // 绑定事件
    backBtn.addEventListener('click', goBack);
    saveBtn.addEventListener('click', saveStories);
    addStoryBtn.addEventListener('click', addStory);

    function initPage() {
        // 获取当前世界ID
        const currentWorldId = localStorage.getItem('currentWorldId');

        // 加载故事记录
        if (currentWorldId) {
            stories = storage.getStoriesByWorldId(currentWorldId);
        } else {
            stories = [];
        }
        renderStories();
    }

    function goBack() {
        window.location.href = '../world-management/index.html';
    }

    function saveStories() {
        // 获取当前世界ID
        const currentWorldId = localStorage.getItem('currentWorldId');

        if (!currentWorldId) {
            alert('请先创建或选择一个世界，然后再保存故事记录');
            window.location.href = '../../main/index.html';
            return;
        }

        // 收集故事记录数据
        const updatedStories = getStories();

        // 保存故事记录
        const world = storage.getWorldById(currentWorldId);
        if (world) {
            // 确保world.stories是数组
            if (!world.stories || !Array.isArray(world.stories)) {
                world.stories = [];
            }
            
            // 清除旧的故事记录ID
            world.stories = [];

            // 保存新的故事记录
            updatedStories.forEach(story => {
                storage.saveStory(story);
                world.stories.push(story.id);
            });

            // 保存世界数据
            const worldSaved = storage.saveWorld(world);
            if (worldSaved) {
                alert('故事记录保存成功！');
                window.location.href = '../world-management/index.html';
            } else {
                alert('保存失败，请重试');
            }
        } else {
            alert('世界不存在，请先创建世界');
            window.location.href = '../../main/index.html';
        }
    }

    function renderStories() {
        storiesEditor.innerHTML = '';

        if (stories.length === 0) {
            addStory();
            return;
        }

        stories.forEach(story => {
            addStory(story);
        });
    }

    function addStory(story = null) {
        const storyItem = document.createElement('div');
        storyItem.className = 'story-item';
        storyItem.style.padding = 'var(--spacing-md)';
        storyItem.style.borderBottom = '1px solid var(--border-color)';
        storyItem.innerHTML = `
            <div style="display: flex; gap: var(--spacing-md); align-items: center; margin-bottom: var(--spacing-sm);">
                <input type="text" placeholder="故事会话名称" style="flex: 1; padding: var(--spacing-sm); border: 1px solid var(--border-color); border-radius: var(--border-radius-md);" value="${story?.name || ''}">
                <input type="date" style="padding: var(--spacing-sm); border: 1px solid var(--border-color); border-radius: var(--border-radius-md);" value="${story?.startTime ? new Date(story.startTime).toISOString().split('T')[0] : ''}">
                <button type="button" class="btn-outline btn-sm delete-story-btn">删除</button>
            </div>
            <textarea placeholder="故事内容摘要" style="width: 100%; padding: var(--spacing-sm); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); resize: vertical; min-height: 100px;">${story?.messages ? story.messages.map(msg => `${msg.sender}: ${msg.content}`).join('\n') : ''}</textarea>
        `;
        storiesEditor.appendChild(storyItem);
    }

    // 事件委托处理删除按钮点击
    storiesEditor.addEventListener('click', function(e) {
        if (e.target.classList.contains('delete-story-btn')) {
            e.target.closest('.story-item').remove();
        }
    });

    function getStories() {
        const stories = [];
        const storyItems = document.querySelectorAll('.story-item');
        storyItems.forEach((item, index) => {
            const nameInput = item.querySelector('input[type="text"]');
            const dateInput = item.querySelector('input[type="date"]');
            const contentInput = item.querySelector('textarea');
            
            if (nameInput.value.trim() || contentInput.value.trim()) {
                const story = {
                    id: `story_${Date.now()}_${index}`,
                    name: nameInput.value.trim() || `故事会话 ${index + 1}`,
                    worldId: localStorage.getItem('currentWorldId'),
                    startTime: dateInput.value ? new Date(dateInput.value).toISOString() : new Date().toISOString(),
                    endTime: null,
                    messages: [],
                    narrationSettings: {
                        style: '描述性',
                        format: '段落'
                    }
                };
                
                // 解析故事内容为消息
                const content = contentInput.value.trim();
                if (content) {
                    const lines = content.split('\n');
                    lines.forEach(line => {
                        const parts = line.split(': ');
                        if (parts.length >= 2) {
                            story.messages.push({
                                id: `msg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
                                sender: parts[0],
                                content: parts.slice(1).join(': '),
                                type: 'character',
                                timestamp: new Date().toISOString()
                            });
                        }
                    });
                }
                
                stories.push(story);
            }
        });
        return stories;
    }
});