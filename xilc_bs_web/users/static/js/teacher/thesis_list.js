// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const filterForm = document.getElementById('filter-form');
    const resetFilterBtn = document.getElementById('reset-filter');
    const thesisItems = document.querySelectorAll('.thesis-item');
    
    // 重置筛选按钮点击事件
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener('click', function(e) {
            // 阻止表单的默认重置行为
            e.preventDefault();
            
            // 重置表单字段
            filterForm.reset();
            
            // 提交表单，执行筛选
            filterForm.submit();
        });
    }
    
    // 为论文列表项添加悬停效果
    thesisItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            this.style.backgroundColor = '#f8f9fa';
        });
        
        item.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '#ffffff';
        });
    });
    
    // 筛选表单提交前的处理
    filterForm.addEventListener('submit', function(e) {
        // 这里可以添加表单验证逻辑
        // 例如：检查必填字段是否填写
        
        // 阻止表单的默认提交行为（如果需要AJAX提交）
        // e.preventDefault();
        
        // 如果需要AJAX提交，可以在这里实现
        // submitFilterForm();
    });
    
    // 筛选表单的AJAX提交函数（如果需要）
    function submitFilterForm() {
        // 获取表单数据
        const formData = new FormData(filterForm);
        
        // 发送AJAX请求
        fetch(filterForm.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // 更新论文列表
                updateThesisList(data.theses);
            } else {
                // 显示错误信息
                showError(data.message);
            }
        })
        .catch(error => {
            // 显示网络错误
            showError('网络错误，请稍后重试');
        });
    }
    
    // 更新论文列表的函数（如果需要）
    function updateThesisList(theses) {
        // 这里可以实现动态更新论文列表的逻辑
        // 例如：清空现有列表，然后根据返回的数据重新渲染
    }
    
    // 显示错误信息的函数
    function showError(message) {
        // 创建错误信息元素
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        errorElement.style.cssText = `
            background-color: #f8d7da;
            color: #721c24;
            padding: 12px;
            border: 1px solid #f5c6cb;
            border-radius: 4px;
            margin-bottom: 16px;
            font-size: 14px;
            text-align: center;
        `;
        
        // 将错误信息添加到筛选区域的顶部
        filterForm.parentNode.insertBefore(errorElement, filterForm);
        
        // 3秒后自动隐藏错误信息
        setTimeout(() => {
            errorElement.remove();
        }, 3000);
    }
    
    // 为状态筛选添加change事件，自动提交表单（可选）
    const statusSelect = document.getElementById('status');
    if (statusSelect) {
        statusSelect.addEventListener('change', function() {
            filterForm.submit();
        });
    }
    
    // 为学生姓名输入框添加回车键提交表单功能
    const studentNameInput = document.getElementById('student_name');
    if (studentNameInput) {
        studentNameInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                filterForm.submit();
            }
        });
    }
    
    // 为论文列表项添加点击事件，跳转到详情页
    thesisItems.forEach(item => {
        const detailLink = item.querySelector('.actions .btn');
        if (detailLink) {
            item.addEventListener('click', function(e) {
                // 如果点击的是按钮本身，不执行额外的跳转
                if (e.target.tagName === 'A' || e.target.closest('.btn')) {
                    return;
                }
                
                // 否则，跳转到详情页
                detailLink.click();
            });
        }
    });
});