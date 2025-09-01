# 📱 Mobile App Development Guide

## Overview
Your Expense Tracker is now mobile-ready! Here are several options to create a mobile app that can fetch and use your data:

## Option 1: Progressive Web App (PWA) ✅ IMPLEMENTED
**Best for**: Quick deployment, cross-platform compatibility

### What's Already Done:
- ✅ PWA manifest file (`manifest.json`)
- ✅ Service worker for offline functionality (`sw.js`)
- ✅ Mobile-optimized UI with touch gestures
- ✅ Install prompts and app-like experience
- ✅ Mobile API for data operations (`mobile-api.js`)

### How to Use:
1. Open `index.html` in Chrome/Safari on your mobile device
2. Tap "Add to Home Screen" when prompted
3. The app will work offline and feel like a native app

---

## Option 2: React Native Mobile App
**Best for**: Native mobile app with advanced features

### Setup Instructions:

1. **Install React Native CLI:**
```bash
npm install -g react-native-cli
npx react-native init ExpenseTrackerMobile
cd ExpenseTrackerMobile
```

2. **Install Dependencies:**
```bash
npm install @react-native-async-storage/async-storage
npm install react-native-vector-icons
npm install react-native-chart-kit
npm install react-native-svg
```

3. **Create Main Component (`App.js`):**
```javascript
import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ExpenseTrackerApp = () => {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({
    type: 'expense',
    description: '',
    amount: '',
    category: 'food',
    date: new Date().toISOString().split('T')[0]
  });

  // Load data from your web app
  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const data = await AsyncStorage.getItem('expenseTrackerData');
      if (data) {
        const parsed = JSON.parse(data);
        setTransactions(parsed.transactions || []);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const saveTransactions = async (newTransactions) => {
    try {
      const data = {
        transactions: newTransactions,
        lastSaved: new Date().toISOString()
      };
      await AsyncStorage.setItem('expenseTrackerData', JSON.stringify(data));
      setTransactions(newTransactions);
    } catch (error) {
      console.error('Error saving transactions:', error);
    }
  };

  const addTransaction = () => {
    if (!form.description || !form.amount) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const newTransaction = {
      id: 'txn_' + Date.now(),
      type: form.type,
      description: form.description,
      amount: parseFloat(form.amount),
      category: form.category,
      date: form.date,
      timestamp: new Date().toISOString()
    };

    const newTransactions = [newTransaction, ...transactions];
    saveTransactions(newTransactions);
    
    // Reset form
    setForm({
      ...form,
      description: '',
      amount: ''
    });
  };

  const calculateSummary = () => {
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    
    return { income, expenses, balance: income - expenses };
  };

  const summary = calculateSummary();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2563eb" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Expense Tracker</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, styles.incomeCard]}>
            <Text style={styles.summaryLabel}>Income</Text>
            <Text style={styles.summaryAmount}>${summary.income.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryCard, styles.expenseCard]}>
            <Text style={styles.summaryLabel}>Expenses</Text>
            <Text style={styles.summaryAmount}>${summary.expenses.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryCard, styles.balanceCard]}>
            <Text style={styles.summaryLabel}>Balance</Text>
            <Text style={[styles.summaryAmount, {color: summary.balance >= 0 ? '#10b981' : '#ef4444'}]}>
              ${summary.balance.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Transaction Form */}
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Add Transaction</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Description"
            value={form.description}
            onChangeText={(text) => setForm({...form, description: text})}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Amount"
            value={form.amount}
            onChangeText={(text) => setForm({...form, amount: text})}
            keyboardType="numeric"
          />
          
          <TouchableOpacity style={styles.addButton} onPress={addTransaction}>
            <Text style={styles.addButtonText}>Add Transaction</Text>
          </TouchableOpacity>
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsContainer}>
          <Text style={styles.transactionsTitle}>Recent Transactions</Text>
          {transactions.slice(0, 10).map(transaction => (
            <View key={transaction.id} style={styles.transactionItem}>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionDescription}>{transaction.description}</Text>
                <Text style={styles.transactionDate}>{transaction.date}</Text>
              </View>
              <Text style={[
                styles.transactionAmount,
                {color: transaction.type === 'income' ? '#10b981' : '#ef4444'}
              ]}>
                {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#2563eb',
    padding: 20,
    paddingTop: 40,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 5,
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  formContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#1e293b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: '#2563eb',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  transactionsContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  transactionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#1e293b',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  transactionDate: {
    fontSize: 14,
    color: '#64748b',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ExpenseTrackerApp;
```

4. **Run the App:**
```bash
# For iOS
npx react-native run-ios

# For Android
npx react-native run-android
```

---

## Option 3: Flutter Mobile App
**Best for**: Single codebase for iOS and Android

### Setup Instructions:

1. **Install Flutter and create project:**
```bash
flutter create expense_tracker_mobile
cd expense_tracker_mobile
```

2. **Add dependencies in `pubspec.yaml`:**
```yaml
dependencies:
  flutter:
    sdk: flutter
  shared_preferences: ^2.2.2
  http: ^1.1.0
  fl_chart: ^0.65.0
  intl: ^0.18.1
```

3. **Create Main App (`lib/main.dart`):**
```dart
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';

void main() {
  runApp(ExpenseTrackerApp());
}

class ExpenseTrackerApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Expense Tracker',
      theme: ThemeData(
        primarySwatch: Colors.blue,
        visualDensity: VisualDensity.adaptivePlatformDensity,
      ),
      home: ExpenseHomePage(),
    );
  }
}

class ExpenseHomePage extends StatefulWidget {
  @override
  _ExpenseHomePageState createState() => _ExpenseHomePageState();
}

class _ExpenseHomePageState extends State<ExpenseHomePage> {
  List<Transaction> transactions = [];
  final _descriptionController = TextEditingController();
  final _amountController = TextEditingController();
  String _selectedType = 'expense';

  @override
  void initState() {
    super.initState();
    _loadTransactions();
  }

  Future<void> _loadTransactions() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    String? data = prefs.getString('expenseTrackerData');
    
    if (data != null) {
      Map<String, dynamic> parsed = json.decode(data);
      List<dynamic> transactionsList = parsed['transactions'] ?? [];
      
      setState(() {
        transactions = transactionsList
            .map((t) => Transaction.fromJson(t))
            .toList();
      });
    }
  }

  Future<void> _saveTransactions() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    
    Map<String, dynamic> data = {
      'transactions': transactions.map((t) => t.toJson()).toList(),
      'lastSaved': DateTime.now().toIso8601String(),
    };
    
    await prefs.setString('expenseTrackerData', json.encode(data));
  }

  void _addTransaction() {
    if (_descriptionController.text.isEmpty || _amountController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Please fill in all fields')),
      );
      return;
    }

    Transaction newTransaction = Transaction(
      id: 'txn_${DateTime.now().millisecondsSinceEpoch}',
      type: _selectedType,
      description: _descriptionController.text,
      amount: double.parse(_amountController.text),
      category: 'general',
      date: DateTime.now().toIso8601String().split('T')[0],
      timestamp: DateTime.now().toIso8601String(),
    );

    setState(() {
      transactions.insert(0, newTransaction);
    });

    _saveTransactions();
    _descriptionController.clear();
    _amountController.clear();
  }

  Map<String, double> _calculateSummary() {
    double income = transactions
        .where((t) => t.type == 'income')
        .fold(0.0, (sum, t) => sum + t.amount);
    
    double expenses = transactions
        .where((t) => t.type == 'expense')
        .fold(0.0, (sum, t) => sum + t.amount);
    
    return {
      'income': income,
      'expenses': expenses,
      'balance': income - expenses,
    };
  }

  @override
  Widget build(BuildContext context) {
    Map<String, double> summary = _calculateSummary();

    return Scaffold(
      appBar: AppBar(
        title: Text('Expense Tracker'),
        backgroundColor: Color(0xFF2563eb),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Summary Cards
            Row(
              children: [
                Expanded(child: _buildSummaryCard('Income', summary['income']!, Colors.green)),
                SizedBox(width: 8),
                Expanded(child: _buildSummaryCard('Expenses', summary['expenses']!, Colors.red)),
                SizedBox(width: 8),
                Expanded(child: _buildSummaryCard('Balance', summary['balance']!, 
                  summary['balance']! >= 0 ? Colors.green : Colors.red)),
              ],
            ),
            
            SizedBox(height: 20),
            
            // Transaction Form
            Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Add Transaction', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    SizedBox(height: 16),
                    
                    DropdownButton<String>(
                      value: _selectedType,
                      onChanged: (String? newValue) {
                        setState(() {
                          _selectedType = newValue!;
                        });
                      },
                      items: ['income', 'expense'].map<DropdownMenuItem<String>>((String value) {
                        return DropdownMenuItem<String>(
                          value: value,
                          child: Text(value.toUpperCase()),
                        );
                      }).toList(),
                    ),
                    
                    TextField(
                      controller: _descriptionController,
                      decoration: InputDecoration(labelText: 'Description'),
                    ),
                    
                    TextField(
                      controller: _amountController,
                      decoration: InputDecoration(labelText: 'Amount'),
                      keyboardType: TextInputType.number,
                    ),
                    
                    SizedBox(height: 16),
                    
                    ElevatedButton(
                      onPressed: _addTransaction,
                      child: Text('Add Transaction'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Color(0xFF2563eb),
                        minimumSize: Size(double.infinity, 40),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            
            SizedBox(height: 20),
            
            // Transactions List
            Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Recent Transactions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    SizedBox(height: 16),
                    
                    ...transactions.take(10).map((transaction) => ListTile(
                      title: Text(transaction.description),
                      subtitle: Text(transaction.date),
                      trailing: Text(
                        '${transaction.type == 'income' ? '+' : '-'}\$${transaction.amount.toStringAsFixed(2)}',
                        style: TextStyle(
                          color: transaction.type == 'income' ? Colors.green : Colors.red,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    )).toList(),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSummaryCard(String title, double amount, Color color) {
    return Card(
      child: Padding(
        padding: EdgeInsets.all(12),
        child: Column(
          children: [
            Text(title, style: TextStyle(fontSize: 12, color: Colors.grey[600])),
            SizedBox(height: 4),
            Text(
              '\$${amount.toStringAsFixed(2)}',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

class Transaction {
  final String id;
  final String type;
  final String description;
  final double amount;
  final String category;
  final String date;
  final String timestamp;

  Transaction({
    required this.id,
    required this.type,
    required this.description,
    required this.amount,
    required this.category,
    required this.date,
    required this.timestamp,
  });

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: json['id'],
      type: json['type'],
      description: json['description'],
      amount: json['amount'].toDouble(),
      category: json['category'],
      date: json['date'],
      timestamp: json['timestamp'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'type': type,
      'description': description,
      'amount': amount,
      'category': category,
      'date': date,
      'timestamp': timestamp,
    };
  }
}
```

---

## Data Synchronization Options

### 1. Web-to-Mobile Data Transfer
- **Export**: Use the export function to download data as JSON
- **Import**: Upload the JSON file to sync data between devices
- **QR Code**: Generate QR codes for quick data transfer

### 2. Cloud Storage Integration
- **Google Drive/iCloud**: Store backup files automatically
- **Firebase**: Real-time sync across devices
- **Custom Backend**: Build your own API server

### 3. Local Network Sync
- Use the Mobile API (`mobile-api.js`) to sync over WiFi
- Set up a local server to share data between devices

## 🚀 Quick Start Recommendations

**For Immediate Use**: Use the PWA (Option 1) - it's already implemented and works great on mobile!

**For Advanced Features**: Choose React Native (Option 2) or Flutter (Option 3) based on your development experience.

**For Cross-Platform**: PWA gives you the best coverage with minimal setup.

The mobile API helper (`mobile-api.js`) provides all the data fetching and management functions you need for any mobile app framework you choose!