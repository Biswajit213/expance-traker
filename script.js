// Expense Tracker Application with Mobile Support
class ExpenseTracker {
    constructor() {
        this.transactions = [];
        this.currentEditId = null;
        this.chart = null;
        this.isOnline = navigator.onLine;
        this.pendingSyncs = [];
        this.initializeApp();
    }

    // Initialize the application
    initializeApp() {
        this.loadFromStorage();
        this.bindEvents();
        this.updateDisplay();
        this.populateFilterCategories();
        this.setDefaultDate();
        this.setupMobileFeatures();
        this.registerServiceWorker();
    }

    // Setup mobile-specific features
    setupMobileFeatures() {
        // Add mobile-specific event listeners
        this.setupTouchGestures();
        this.setupOfflineSupport();
        this.setupInstallPrompt();
        
        // Add mobile optimizations
        this.optimizeForMobile();
    }

    // Register service worker for PWA functionality
    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js');
                console.log('ServiceWorker registered successfully:', registration.scope);
                
                // Listen for updates
                registration.addEventListener('updatefound', () => {
                    this.showNotification('App update available! Refresh to get the latest version.', 'info');
                });
            } catch (error) {
                console.log('ServiceWorker registration failed:', error);
            }
        }
    }

    // Setup touch gestures for mobile
    setupTouchGestures() {
        let touchStartX = 0;
        let touchEndX = 0;
        
        // Add swipe to delete functionality
        document.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        });
        
        document.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            this.handleSwipeGesture(e.target);
        });
    }
    
    // Handle swipe gestures
    handleSwipeGesture(target) {
        const swipeThreshold = 100;
        const swipeDistance = touchEndX - touchStartX;
        
        if (Math.abs(swipeDistance) > swipeThreshold) {
            const transactionItem = target.closest('.transaction-item');
            if (transactionItem) {
                const transactionId = transactionItem.dataset.id;
                if (swipeDistance < 0) { // Swipe left to delete
                    this.confirmDelete(transactionId);
                }
            }
        }
    }

    // Setup offline support
    setupOfflineSupport() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.showNotification('Back online! Syncing data...', 'success');
            this.syncPendingData();
        });
        
        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.showNotification('You are offline. Changes will be saved locally.', 'warning');
        });
    }

    // Setup PWA install prompt
    setupInstallPrompt() {
        let deferredPrompt;
        
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            
            // Show install button
            this.showInstallPrompt(deferredPrompt);
        });
        
        window.addEventListener('appinstalled', () => {
            this.showNotification('App installed successfully!', 'success');
            deferredPrompt = null;
        });
    }

    // Show install prompt
    showInstallPrompt(deferredPrompt) {
        const installBanner = document.createElement('div');
        installBanner.className = 'install-banner';
        installBanner.innerHTML = `
            <div class="install-content">
                <i class="fas fa-mobile-alt"></i>
                <span>Install Expense Tracker for quick access!</span>
                <button id="install-btn">Install</button>
                <button id="dismiss-btn">×</button>
            </div>
        `;
        
        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .install-banner {
                position: fixed;
                bottom: 20px;
                left: 20px;
                right: 20px;
                background: var(--primary-color);
                color: white;
                padding: 15px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 1000;
                animation: slideUp 0.3s ease;
            }
            .install-content {
                display: flex;
                align-items: center;
                gap: 10px;
                font-size: 14px;
            }
            .install-content button {
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
            }
            .install-content button:hover {
                background: rgba(255,255,255,0.3);
            }
            #dismiss-btn {
                margin-left: auto;
                padding: 4px 8px !important;
            }
            @keyframes slideUp {
                from { transform: translateY(100%); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(installBanner);
        
        // Handle install click
        document.getElementById('install-btn').addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`User response to install prompt: ${outcome}`);
                deferredPrompt = null;
            }
            installBanner.remove();
        });
        
        // Handle dismiss click
        document.getElementById('dismiss-btn').addEventListener('click', () => {
            installBanner.remove();
        });
        
        // Auto-hide after 10 seconds
        setTimeout(() => {
            if (installBanner.parentElement) {
                installBanner.remove();
            }
        }, 10000);
    }

    // Optimize for mobile devices
    optimizeForMobile() {
        // Add mobile-specific CSS class
        if (this.isMobileDevice()) {
            document.body.classList.add('mobile-device');
        }
        
        // Optimize form inputs for mobile
        const amountInput = document.getElementById('transaction-amount');
        amountInput.setAttribute('inputmode', 'decimal');
        amountInput.setAttribute('pattern', '[0-9]*');
        
        // Add haptic feedback for supported devices
        if ('vibrate' in navigator) {
            this.setupHapticFeedback();
        }
    }

    // Check if device is mobile
    isMobileDevice() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    // Setup haptic feedback
    setupHapticFeedback() {
        const buttons = document.querySelectorAll('button');
        buttons.forEach(button => {
            button.addEventListener('click', () => {
                navigator.vibrate(50); // Short vibration
            });
        });
    }

    // Sync pending data when back online
    async syncPendingData() {
        if (this.pendingSyncs.length > 0) {
            try {
                // Process pending syncs
                for (const sync of this.pendingSyncs) {
                    await this.processSyncItem(sync);
                }
                this.pendingSyncs = [];
                this.saveToStorage();
                this.showNotification('Data synced successfully!', 'success');
            } catch (error) {
                console.error('Sync failed:', error);
                this.showNotification('Sync failed. Will retry later.', 'error');
            }
        }
    }

    // Process individual sync item
    async processSyncItem(syncItem) {
        // This would connect to a backend API if available
        // For now, just log the sync attempt
        console.log('Processing sync item:', syncItem);
        return Promise.resolve();
    }

    // Set default date to today
    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('transaction-date').value = today;
    }

    // Bind event listeners
    bindEvents() {
        // Form submission
        document.getElementById('expense-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmission();
        });

        // Cancel edit button
        document.getElementById('cancel-btn').addEventListener('click', () => {
            this.cancelEdit();
        });

        // Filter events
        document.getElementById('filter-category').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('filter-type').addEventListener('change', () => {
            this.applyFilters();
        });

        // Action buttons
        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('import-file').addEventListener('change', (e) => {
            this.importData(e);
        });

        document.getElementById('clear-all-btn').addEventListener('click', () => {
            this.showConfirmation('Are you sure you want to clear all transactions? This action cannot be undone.', () => {
                this.clearAllTransactions();
            });
        });

        // Modal events
        document.getElementById('confirm-yes').addEventListener('click', () => {
            this.executeConfirmAction();
        });

        document.getElementById('confirm-no').addEventListener('click', () => {
            this.hideConfirmation();
        });

        // Close modal on outside click
        document.getElementById('confirmation-modal').addEventListener('click', (e) => {
            if (e.target.id === 'confirmation-modal') {
                this.hideConfirmation();
            }
        });

        // Dynamic category filtering based on transaction type
        document.getElementById('transaction-type').addEventListener('change', (e) => {
            this.updateCategoryOptions(e.target.value);
        });
    }

    // Update category options based on transaction type
    updateCategoryOptions(type) {
        const categorySelect = document.getElementById('transaction-category');
        const currentValue = categorySelect.value;
        
        // Clear current options except the first one
        categorySelect.innerHTML = '<option value="">Select Category</option>';
        
        if (type === 'income') {
            const incomeCategories = [
                { value: 'salary', text: 'Salary' },
                { value: 'freelance', text: 'Freelance' },
                { value: 'investment', text: 'Investment' },
                { value: 'business', text: 'Business' },
                { value: 'other-income', text: 'Other Income' }
            ];
            
            incomeCategories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.value;
                option.textContent = cat.text;
                categorySelect.appendChild(option);
            });
        } else if (type === 'expense') {
            const expenseCategories = [
                { value: 'food', text: 'Food & Dining' },
                { value: 'transportation', text: 'Transportation' },
                { value: 'entertainment', text: 'Entertainment' },
                { value: 'utilities', text: 'Utilities' },
                { value: 'healthcare', text: 'Healthcare' },
                { value: 'shopping', text: 'Shopping' },
                { value: 'education', text: 'Education' },
                { value: 'travel', text: 'Travel' },
                { value: 'other-expense', text: 'Other Expense' }
            ];
            
            expenseCategories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.value;
                option.textContent = cat.text;
                categorySelect.appendChild(option);
            });
        }
        
        // Restore previous value if it exists in new options
        if (currentValue) {
            categorySelect.value = currentValue;
        }
    }

    // Handle form submission
    handleFormSubmission() {
        if (!this.validateForm()) {
            return;
        }

        const formData = this.getFormData();
        
        if (this.currentEditId) {
            this.updateTransaction(this.currentEditId, formData);
        } else {
            this.addTransaction(formData);
        }

        this.resetForm();
        this.updateDisplay();
        this.saveToStorage();
    }

    // Validate form data
    validateForm() {
        const errors = [];
        const form = document.getElementById('expense-form');
        const formData = new FormData(form);

        // Get form values
        const type = document.getElementById('transaction-type').value;
        const date = document.getElementById('transaction-date').value;
        const description = document.getElementById('transaction-description').value.trim();
        const category = document.getElementById('transaction-category').value;
        const amount = parseFloat(document.getElementById('transaction-amount').value);

        // Validation rules
        if (!type) {
            errors.push('Please select a transaction type.');
        }

        if (!date) {
            errors.push('Please select a date.');
        } else {
            const selectedDate = new Date(date);
            const today = new Date();
            today.setHours(23, 59, 59, 999); // End of today
            
            if (selectedDate > today) {
                errors.push('Date cannot be in the future.');
            }
        }

        if (!description) {
            errors.push('Please enter a description.');
        } else if (description.length < 3) {
            errors.push('Description must be at least 3 characters long.');
        } else if (description.length > 100) {
            errors.push('Description must be less than 100 characters.');
        }

        if (!category) {
            errors.push('Please select a category.');
        }

        if (!amount || isNaN(amount)) {
            errors.push('Please enter a valid amount.');
        } else if (amount <= 0) {
            errors.push('Amount must be greater than 0.');
        } else if (amount > 1000000) {
            errors.push('Amount cannot exceed $1,000,000.');
        }

        // Display errors or hide error message
        this.displayErrors(errors);
        return errors.length === 0;
    }

    // Display validation errors
    displayErrors(errors) {
        const errorElement = document.getElementById('error-message');
        
        if (errors.length > 0) {
            errorElement.innerHTML = '<strong>Please fix the following errors:</strong><ul>' + 
                errors.map(error => `<li>${error}</li>`).join('') + '</ul>';
            errorElement.classList.add('show');
        } else {
            errorElement.classList.remove('show');
        }
    }

    // Get form data
    getFormData() {
        return {
            id: this.currentEditId || this.generateId(),
            type: document.getElementById('transaction-type').value,
            date: document.getElementById('transaction-date').value,
            description: document.getElementById('transaction-description').value.trim(),
            category: document.getElementById('transaction-category').value,
            amount: parseFloat(document.getElementById('transaction-amount').value),
            timestamp: new Date().toISOString()
        };
    }

    // Generate unique ID
    generateId() {
        return 'txn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Add new transaction
    addTransaction(transaction) {
        this.transactions.unshift(transaction); // Add to beginning for newest first
        this.showNotification(`Transaction added successfully!`, 'success');
    }

    // Update existing transaction
    updateTransaction(id, updatedData) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = { ...updatedData, id };
            this.showNotification(`Transaction updated successfully!`, 'success');
        }
    }

    // Delete transaction
    deleteTransaction(id) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions.splice(index, 1);
            this.updateDisplay();
            this.saveToStorage();
            this.showNotification(`Transaction deleted successfully!`, 'success');
        }
    }

    // Edit transaction
    editTransaction(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (!transaction) return;

        // Populate form with transaction data
        document.getElementById('transaction-type').value = transaction.type;
        this.updateCategoryOptions(transaction.type); // Update categories first
        document.getElementById('transaction-date').value = transaction.date;
        document.getElementById('transaction-description').value = transaction.description;
        document.getElementById('transaction-category').value = transaction.category;
        document.getElementById('transaction-amount').value = transaction.amount;

        // Update UI for edit mode
        this.currentEditId = id;
        document.getElementById('submit-btn').innerHTML = '<i class="fas fa-save"></i> Update Transaction';
        document.getElementById('cancel-btn').style.display = 'block';
        
        // Scroll to form
        document.querySelector('.transaction-form').scrollIntoView({ behavior: 'smooth' });
    }

    // Cancel edit mode
    cancelEdit() {
        this.currentEditId = null;
        this.resetForm();
        document.getElementById('submit-btn').innerHTML = '<i class="fas fa-plus"></i> Add Transaction';
        document.getElementById('cancel-btn').style.display = 'none';
    }

    // Reset form
    resetForm() {
        document.getElementById('expense-form').reset();
        document.getElementById('error-message').classList.remove('show');
        this.setDefaultDate();
        this.updateCategoryOptions(''); // Reset categories
    }

    // Update all displays
    updateDisplay() {
        this.updateSummary();
        this.renderTransactions();
        this.updateChart();
    }

    // Update summary cards
    updateSummary() {
        const summary = this.calculateSummary();
        
        document.getElementById('total-income').textContent = this.formatCurrency(summary.totalIncome);
        document.getElementById('total-expenses').textContent = this.formatCurrency(summary.totalExpenses);
        document.getElementById('net-balance').textContent = this.formatCurrency(summary.netBalance);
        
        // Update balance card color based on positive/negative
        const balanceCard = document.querySelector('.summary-card.balance');
        const balanceAmount = document.getElementById('net-balance');
        
        if (summary.netBalance >= 0) {
            balanceAmount.style.color = '#10b981';
        } else {
            balanceAmount.style.color = '#ef4444';
        }
    }

    // Calculate financial summary
    calculateSummary() {
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
            
        const totalExpenses = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
            
        return {
            totalIncome,
            totalExpenses,
            netBalance: totalIncome - totalExpenses
        };
    }

    // Render transactions list
    renderTransactions() {
        const container = document.getElementById('transactions-list');
        const filteredTransactions = this.getFilteredTransactions();
        
        if (filteredTransactions.length === 0) {
            container.innerHTML = `
                <div class="no-transactions">
                    <i class="fas fa-receipt"></i>
                    <p>No transactions found matching your filters.</p>
                </div>
            `;
            return;
        }

        const transactionsHTML = filteredTransactions.map(transaction => {
            return `
                <div class="transaction-item ${transaction.type} fade-in" data-id="${transaction.id}">
                    <div class="transaction-details">
                        <div class="transaction-description">${this.escapeHtml(transaction.description)}</div>
                        <div class="transaction-meta">
                            ${this.formatDate(transaction.date)}
                            <span class="transaction-category">${this.getCategoryDisplayName(transaction.category)}</span>
                        </div>
                    </div>
                    <div class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                    </div>
                    <div class="transaction-actions">
                        <button class="edit-btn" onclick="expenseTracker.editTransaction('${transaction.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="delete-btn" onclick="expenseTracker.confirmDelete('${transaction.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = transactionsHTML;
    }

    // Get category display name
    getCategoryDisplayName(category) {
        const categoryMap = {
            'salary': 'Salary',
            'freelance': 'Freelance',
            'investment': 'Investment',
            'business': 'Business',
            'other-income': 'Other Income',
            'food': 'Food & Dining',
            'transportation': 'Transportation',
            'entertainment': 'Entertainment',
            'utilities': 'Utilities',
            'healthcare': 'Healthcare',
            'shopping': 'Shopping',
            'education': 'Education',
            'travel': 'Travel',
            'other-expense': 'Other Expense'
        };
        
        return categoryMap[category] || category;
    }

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Format currency
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    // Format date
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    // Populate filter categories
    populateFilterCategories() {
        const filterSelect = document.getElementById('filter-category');
        const categories = [...new Set(this.transactions.map(t => t.category))].sort();
        
        // Clear existing options except "All Categories"
        filterSelect.innerHTML = '<option value="">All Categories</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = this.getCategoryDisplayName(category);
            filterSelect.appendChild(option);
        });
    }

    // Apply filters
    applyFilters() {
        this.renderTransactions();
        this.updateChart();
    }

    // Get filtered transactions
    getFilteredTransactions() {
        const categoryFilter = document.getElementById('filter-category').value;
        const typeFilter = document.getElementById('filter-type').value;
        
        return this.transactions.filter(transaction => {
            const categoryMatch = !categoryFilter || transaction.category === categoryFilter;
            const typeMatch = !typeFilter || transaction.type === typeFilter;
            return categoryMatch && typeMatch;
        });
    }

    // Update chart
    updateChart() {
        const chartContainer = document.querySelector('.chart-container');
        const canvas = document.getElementById('expense-chart');
        const noDataDiv = document.getElementById('no-chart-data');
        
        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js is not loaded yet. Retrying in 1 second...');
            setTimeout(() => this.updateChart(), 1000);
            return;
        }
        
        // Get expense transactions only
        const expenseTransactions = this.transactions.filter(t => t.type === 'expense');
        
        if (expenseTransactions.length === 0) {
            canvas.style.display = 'none';
            noDataDiv.style.display = 'block';
            if (this.chart) {
                this.chart.destroy();
                this.chart = null;
            }
            return;
        }
        
        canvas.style.display = 'block';
        noDataDiv.style.display = 'none';
        
        try {
            // Calculate category totals
            const categoryTotals = {};
            expenseTransactions.forEach(transaction => {
                const category = this.getCategoryDisplayName(transaction.category);
                categoryTotals[category] = (categoryTotals[category] || 0) + transaction.amount;
            });
            
            const labels = Object.keys(categoryTotals);
            const data = Object.values(categoryTotals);
            const colors = this.generateColors(labels.length);
            
            // Destroy existing chart
            if (this.chart) {
                this.chart.destroy();
                this.chart = null;
            }
            
            // Create new chart
            const ctx = canvas.getContext('2d');
            this.chart = new Chart(ctx, {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        data: data,
                        backgroundColor: colors,
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                font: {
                                    size: 12
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: (context) => {
                                    const label = context.label;
                                    const value = this.formatCurrency(context.raw);
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((context.raw / total) * 100).toFixed(1);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    },
                    animation: {
                        animateScale: true,
                        animateRotate: true
                    }
                }
            });
            
            console.log('Chart created successfully with', labels.length, 'categories');
            
        } catch (error) {
            console.error('Error creating chart:', error);
            canvas.style.display = 'none';
            noDataDiv.style.display = 'block';
            noDataDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle"></i>
                <p>Error loading chart. Please try refreshing the page.</p>
            `;
        }
    }

    // Generate colors for chart
    generateColors(count) {
        const colors = [
            '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6',
            '#f97316', '#06b6d4', '#84cc16', '#ec4899', '#6366f1'
        ];
        
        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(colors[i % colors.length]);
        }
        return result;
    }

    // Confirmation dialog
    showConfirmation(message, callback) {
        document.getElementById('confirmation-message').textContent = message;
        document.getElementById('confirmation-modal').classList.add('show');
        this.confirmCallback = callback;
    }

    hideConfirmation() {
        document.getElementById('confirmation-modal').classList.remove('show');
        this.confirmCallback = null;
    }

    executeConfirmAction() {
        if (this.confirmCallback) {
            this.confirmCallback();
        }
        this.hideConfirmation();
    }

    // Confirm delete transaction
    confirmDelete(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (transaction) {
            this.showConfirmation(
                `Are you sure you want to delete "${transaction.description}"?`,
                () => this.deleteTransaction(id)
            );
        }
    }

    // Clear all transactions
    clearAllTransactions() {
        this.transactions = [];
        this.updateDisplay();
        this.saveToStorage();
        this.populateFilterCategories();
        this.showNotification('All transactions cleared!', 'success');
    }

    // Export data to JSON
    exportData() {
        if (this.transactions.length === 0) {
            this.showNotification('No transactions to export!', 'warning');
            return;
        }

        const data = {
            transactions: this.transactions,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `expense-tracker-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        this.showNotification('Data exported successfully!', 'success');
    }

    // Import data from JSON
    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                // Validate data structure
                if (!data.transactions || !Array.isArray(data.transactions)) {
                    throw new Error('Invalid file format');
                }

                // Validate each transaction
                const validTransactions = data.transactions.filter(t => {
                    return t.id && t.type && t.date && t.description && 
                           t.category && typeof t.amount === 'number';
                });

                if (validTransactions.length === 0) {
                    throw new Error('No valid transactions found in file');
                }

                // Ask for confirmation before importing
                this.showConfirmation(
                    `Import ${validTransactions.length} transactions? This will replace all current data.`,
                    () => {
                        this.transactions = validTransactions;
                        this.updateDisplay();
                        this.saveToStorage();
                        this.populateFilterCategories();
                        this.showNotification(`Successfully imported ${validTransactions.length} transactions!`, 'success');
                    }
                );

            } catch (error) {
                this.showNotification('Error importing file: ' + error.message, 'error');
            }
        };

        reader.readAsText(file);
        event.target.value = ''; // Reset file input
    }

    // Show notification
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;

        // Add styles if not already added
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    padding: 1rem 1.5rem;
                    border-radius: 8px;
                    color: white;
                    font-weight: 600;
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    animation: slideInRight 0.3s ease;
                    max-width: 400px;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                }
                .notification.success { background-color: #10b981; }
                .notification.error { background-color: #ef4444; }
                .notification.warning { background-color: #f59e0b; }
                .notification.info { background-color: #3b82f6; }
                .notification button {
                    background: none;
                    border: none;
                    color: white;
                    font-size: 1.2rem;
                    cursor: pointer;
                    padding: 0;
                    width: 20px;
                    height: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 3000);
    }

    // Local storage methods
    saveToStorage() {
        try {
            localStorage.setItem('expenseTrackerData', JSON.stringify({
                transactions: this.transactions,
                lastSaved: new Date().toISOString()
            }));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            this.showNotification('Error saving data locally', 'error');
        }
    }

    loadFromStorage() {
        try {
            const data = localStorage.getItem('expenseTrackerData');
            if (data) {
                const parsed = JSON.parse(data);
                this.transactions = parsed.transactions || [];
            }
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            this.transactions = [];
        }
    }
}

// Initialize the application when the page loads
let expenseTracker;

// Wait for both DOM and Chart.js to load
function initializeWhenReady() {
    if (typeof Chart !== 'undefined') {
        expenseTracker = new ExpenseTracker();
        console.log('Expense Tracker initialized with Chart.js support');
    } else {
        console.log('Waiting for Chart.js to load...');
        setTimeout(initializeWhenReady, 100);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initializeWhenReady();
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + N: Add new transaction (focus on description field)
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        document.getElementById('transaction-description').focus();
    }
    
    // Escape: Cancel edit mode
    if (e.key === 'Escape' && expenseTracker.currentEditId) {
        expenseTracker.cancelEdit();
    }
});

// Service Worker for offline functionality (optional enhancement)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}