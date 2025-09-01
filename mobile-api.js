/**
 * Mobile API Helper for Expense Tracker
 * Provides data fetching and syncing capabilities for mobile apps
 */

class MobileAPI {
    constructor() {
        this.baseUrl = window.location.origin;
        this.storageKey = 'expenseTrackerData';
        this.syncQueue = [];
    }

    /**
     * Get all transactions from local storage
     * @returns {Promise<Array>} Array of transactions
     */
    async getTransactions() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (data) {
                const parsed = JSON.parse(data);
                return parsed.transactions || [];
            }
            return [];
        } catch (error) {
            console.error('Error fetching transactions:', error);
            throw new Error('Failed to fetch transactions');
        }
    }

    /**
     * Add a new transaction
     * @param {Object} transaction - Transaction object
     * @returns {Promise<Object>} Created transaction
     */
    async addTransaction(transaction) {
        try {
            const transactions = await this.getTransactions();
            const newTransaction = {
                ...transaction,
                id: this.generateId(),
                timestamp: new Date().toISOString()
            };
            
            transactions.unshift(newTransaction);
            await this.saveTransactions(transactions);
            
            return newTransaction;
        } catch (error) {
            console.error('Error adding transaction:', error);
            throw new Error('Failed to add transaction');
        }
    }

    /**
     * Update an existing transaction
     * @param {string} id - Transaction ID
     * @param {Object} updates - Transaction updates
     * @returns {Promise<Object>} Updated transaction
     */
    async updateTransaction(id, updates) {
        try {
            const transactions = await this.getTransactions();
            const index = transactions.findIndex(t => t.id === id);
            
            if (index === -1) {
                throw new Error('Transaction not found');
            }
            
            transactions[index] = { ...transactions[index], ...updates };
            await this.saveTransactions(transactions);
            
            return transactions[index];
        } catch (error) {
            console.error('Error updating transaction:', error);
            throw new Error('Failed to update transaction');
        }
    }

    /**
     * Delete a transaction
     * @param {string} id - Transaction ID
     * @returns {Promise<boolean>} Success status
     */
    async deleteTransaction(id) {
        try {
            const transactions = await this.getTransactions();
            const filteredTransactions = transactions.filter(t => t.id !== id);
            
            await this.saveTransactions(filteredTransactions);
            return true;
        } catch (error) {
            console.error('Error deleting transaction:', error);
            throw new Error('Failed to delete transaction');
        }
    }

    /**
     * Get financial summary
     * @returns {Promise<Object>} Financial summary
     */
    async getSummary() {
        try {
            const transactions = await this.getTransactions();
            
            const totalIncome = transactions
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);
                
            const totalExpenses = transactions
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);
                
            return {
                totalIncome,
                totalExpenses,
                netBalance: totalIncome - totalExpenses,
                transactionCount: transactions.length
            };
        } catch (error) {
            console.error('Error calculating summary:', error);
            throw new Error('Failed to calculate summary');
        }
    }

    /**
     * Get expense distribution by category
     * @returns {Promise<Object>} Category distribution
     */
    async getExpenseDistribution() {
        try {
            const transactions = await this.getTransactions();
            const expenses = transactions.filter(t => t.type === 'expense');
            
            const distribution = {};
            expenses.forEach(expense => {
                if (distribution[expense.category]) {
                    distribution[expense.category] += expense.amount;
                } else {
                    distribution[expense.category] = expense.amount;
                }
            });
            
            return distribution;
        } catch (error) {
            console.error('Error calculating distribution:', error);
            throw new Error('Failed to calculate expense distribution');
        }
    }

    /**
     * Export all data as JSON
     * @returns {Promise<Object>} Complete data export
     */
    async exportData() {
        try {
            const transactions = await this.getTransactions();
            const summary = await this.getSummary();
            
            return {
                transactions,
                summary,
                exportDate: new Date().toISOString(),
                version: '1.0.0',
                source: 'expense-tracker-web'
            };
        } catch (error) {
            console.error('Error exporting data:', error);
            throw new Error('Failed to export data');
        }
    }

    /**
     * Import data from JSON
     * @param {Object} data - Data to import
     * @returns {Promise<boolean>} Success status
     */
    async importData(data) {
        try {
            if (!data.transactions || !Array.isArray(data.transactions)) {
                throw new Error('Invalid data format');
            }
            
            // Validate transaction structure
            const validTransactions = data.transactions.filter(t => {
                return t.id && t.type && t.date && t.description && 
                       t.category && typeof t.amount === 'number';
            });
            
            if (validTransactions.length === 0) {
                throw new Error('No valid transactions found');
            }
            
            await this.saveTransactions(validTransactions);
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            throw new Error('Failed to import data: ' + error.message);
        }
    }

    /**
     * Backup data to device (for mobile apps)
     * @returns {Promise<string>} Backup file content
     */
    async createBackup() {
        try {
            const exportData = await this.exportData();
            const backupContent = JSON.stringify(exportData, null, 2);
            
            // For web: download as file
            if (typeof window !== 'undefined') {
                const blob = new Blob([backupContent], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                
                const link = document.createElement('a');
                link.href = url;
                link.download = `expense-backup-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                URL.revokeObjectURL(url);
            }
            
            return backupContent;
        } catch (error) {
            console.error('Error creating backup:', error);
            throw new Error('Failed to create backup');
        }
    }

    /**
     * Restore from backup
     * @param {string} backupContent - Backup file content
     * @returns {Promise<boolean>} Success status
     */
    async restoreFromBackup(backupContent) {
        try {
            const data = JSON.parse(backupContent);
            return await this.importData(data);
        } catch (error) {
            console.error('Error restoring backup:', error);
            throw new Error('Failed to restore backup');
        }
    }

    /**
     * Get app statistics
     * @returns {Promise<Object>} App statistics
     */
    async getStatistics() {
        try {
            const transactions = await this.getTransactions();
            const summary = await this.getSummary();
            
            // Calculate additional stats
            const categories = [...new Set(transactions.map(t => t.category))];
            const oldestTransaction = transactions.length > 0 ? 
                new Date(Math.min(...transactions.map(t => new Date(t.date)))) : null;
            const newestTransaction = transactions.length > 0 ? 
                new Date(Math.max(...transactions.map(t => new Date(t.date)))) : null;
            
            return {
                ...summary,
                totalCategories: categories.length,
                oldestTransaction: oldestTransaction ? oldestTransaction.toISOString() : null,
                newestTransaction: newestTransaction ? newestTransaction.toISOString() : null,
                averageTransactionAmount: transactions.length > 0 ? 
                    transactions.reduce((sum, t) => sum + t.amount, 0) / transactions.length : 0
            };
        } catch (error) {
            console.error('Error calculating statistics:', error);
            throw new Error('Failed to calculate statistics');
        }
    }

    /**
     * Save transactions to local storage
     * @private
     */
    async saveTransactions(transactions) {
        try {
            const data = {
                transactions,
                lastSaved: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('Error saving transactions:', error);
            throw new Error('Failed to save transactions');
        }
    }

    /**
     * Generate unique ID
     * @private
     */
    generateId() {
        return 'txn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Queue operation for sync (when offline)
     * @private
     */
    queueForSync(operation) {
        this.syncQueue.push({
            ...operation,
            timestamp: Date.now()
        });
        
        // Save sync queue to localStorage
        try {
            localStorage.setItem('expenseTrackerSyncQueue', JSON.stringify(this.syncQueue));
        } catch (error) {
            console.error('Error saving sync queue:', error);
        }
    }

    /**
     * Process sync queue (when back online)
     */
    async processSyncQueue() {
        try {
            const queueData = localStorage.getItem('expenseTrackerSyncQueue');
            if (queueData) {
                this.syncQueue = JSON.parse(queueData);
            }
            
            // Process each queued operation
            for (const operation of this.syncQueue) {
                await this.processQueuedOperation(operation);
            }
            
            // Clear the queue
            this.syncQueue = [];
            localStorage.removeItem('expenseTrackerSyncQueue');
            
            return true;
        } catch (error) {
            console.error('Error processing sync queue:', error);
            return false;
        }
    }

    /**
     * Process individual queued operation
     * @private
     */
    async processQueuedOperation(operation) {
        // In a real app, this would sync with a backend server
        // For now, operations are already applied locally
        console.log('Processing queued operation:', operation);
        return Promise.resolve();
    }
}

// Create global instance for mobile apps to use
if (typeof window !== 'undefined') {
    window.MobileAPI = MobileAPI;
}

// Export for Node.js environments (React Native, etc.)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileAPI;
}