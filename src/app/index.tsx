import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import {
  addExpense,
  getFilteredExpenses,
  updateExpense,
  deleteExpense,
  getFilteredTotal,
} from '../../db/database';

const CATEGORIES = ['Food', 'Transport', 'Bills', 'Other'];
const FILTER_OPTIONS = ['All', ...CATEGORIES];

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();

  const [expenses, setExpenses] = useState<
    {
      id: number;
      title: string;
      amount: number;
      category: string;
      date: string;
    }[]
  >([]);

  const [total, setTotal] = useState(0);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    const data = await getFilteredExpenses(db, selectedFilter, searchQuery);
    const sum = await getFilteredTotal(db, selectedFilter, searchQuery);

    setExpenses(data);
    setTotal(sum);
  }, [db, selectedFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);

    if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid title and amount.');
      return;
    }

    console.log('Database:', db);
    console.log('addExpense:', typeof addExpense);
    console.log('runAsync:', typeof db.runAsync);

    if (editingId !== null) {
      await updateExpense(db, editingId, title.trim(), parsedAmount, category);
    } else {
      await addExpense(db, title.trim(), parsedAmount, category);
    }

    resetForm();
    await loadData();
  };

  const handleStartEdit = (item: {
    id: number;
    title: string;
    amount: number;
    category: string;
  }) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
  };

  const handleDelete = async (id: number) => {
    await deleteExpense(db, id);

    if (editingId === id) {
      resetForm();
    }

    await loadData();
  };

  return (
    <View style={styles.container}>
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {selectedFilter === 'All' ? 'Total Spent' : `${selectedFilter} Total`}
        </Text>
        <Text style={styles.summaryAmount}>Rs. {total.toFixed(2)}</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null ? 'Edit Expense' : 'New Expense'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Expense title (Lunch)"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount (450)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, category === cat && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat && styles.chipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.formButtonRow}>
          <TouchableOpacity
            style={[
              styles.addButton,
              editingId !== null && styles.updateButton,
            ]}
            onPress={handleSave}
          >
            <Text style={styles.addButtonText}>
              {editingId !== null ? 'Update Expense' : '+ Add Expense'}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search expenses by title..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                selectedFilter === filter && styles.filterChipActive,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === filter && styles.filterChipTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matching expenses found.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, editingId === item.id && styles.cardEditing]}
            onPress={() => handleStartEdit(item)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.cardRight}>
              <Text style={styles.cardAmount}>
                Rs. {item.amount.toFixed(2)}
              </Text>

              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    padding: 12,
    paddingTop: 35,
  },
  summaryCard: {
    backgroundColor: '#202D43',
    padding: 15,
    borderRadius: 9,
    marginBottom: 12,
  },
  summaryLabel: {
    color: '#BFC9D8',
    fontSize: 11,
    marginBottom: 4,
  },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 9,
    marginBottom: 10,
  },
  formTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#263449',
    marginBottom: 8,
  },
  input: {
    height: 37,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 10,
    fontSize: 12,
    marginBottom: 7,
    backgroundColor: '#FFFFFF',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 5,
  },
  chip: {
    backgroundColor: '#E9EDF2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
  },
  chipActive: {
    backgroundColor: '#2865E8',
  },
  chipText: {
    fontSize: 10,
    color: '#657080',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  formButtonRow: {
    flexDirection: 'row',
    gap: 6,
  },
  addButton: {
    flex: 1,
    backgroundColor: '#2865E8',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  updateButton: {
    backgroundColor: '#07966C',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  cancelButton: {
    backgroundColor: '#E5E7EB',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 11,
    fontWeight: 'bold',
  },
  searchInput: {
    height: 38,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 7,
    paddingHorizontal: 10,
    fontSize: 12,
    marginBottom: 9,
  },
  filterContainer: {
    marginBottom: 10,
  },
  filterChip: {
    backgroundColor: '#E9EDF2',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#202D43',
  },
  filterChipText: {
    color: '#657080',
    fontSize: 10,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  listContent: {
    paddingBottom: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#89919D',
    fontSize: 12,
    marginTop: 15,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  cardEditing: {
    backgroundColor: '#E8F8F2',
    borderColor: '#8DD5B9',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#263449',
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 10,
    color: '#9299A5',
  },
  cardAmount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#263449',
    marginBottom: 5,
  },
  deleteText: {
    color: '#E05A5A',
    fontSize: 10,
  },
});
