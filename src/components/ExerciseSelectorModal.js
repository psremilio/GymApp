import React, { useState, useMemo } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, FlatList, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../logic/theme';
import Button from './Button';
import { MUSCLE_GROUPS } from '../logic/database'; // Muss gestellt sein

const ExerciseSelectorModal = ({ visible, onClose, onSelect, onAddCustom, exercises = [] }) => {
    const [activeTab, setActiveTab] = useState('library'); // 'library' or 'create'
    const [searchQuery, setSearchQuery] = useState('');

    // Create Form State
    const [newName, setNewName] = useState('');
    const [newMuscle, setNewMuscle] = useState('Brust'); // Default
    const [newType, setNewType] = useState('machine');
    const [newEquipment, setNewEquipment] = useState('Maschine');
    const [newImage, setNewImage] = useState('');

    const filteredExercises = useMemo(() => {
        if (!searchQuery) return exercises;
        return exercises.filter(ex =>
            ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ex.muscle.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [exercises, searchQuery]);

    const handleCreate = () => {
        if (!newName) return;
        const newExercise = {
            name: newName,
            muscle: newMuscle,
            type: newType, // compound / isolation
            equipment: newEquipment,
            image: newImage,
            custom: true
        };
        onAddCustom(newExercise);
        // Reset
        setNewName('');
        setNewImage('');
        setActiveTab('library');
    };

    const renderLibrary = () => (
        <View style={{ flex: 1 }}>
            <View style={styles.searchContainer}>
                <Feather name="search" size={20} color={COLORS.textSec} style={{ marginRight: 10 }} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Übung suchen..."
                    placeholderTextColor={COLORS.textSec}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Feather name="x" size={20} color={COLORS.textSec} />
                    </TouchableOpacity>
                )}
            </View>
            <FlatList
                data={filteredExercises}
                keyExtractor={(item, index) => item.id || item.name + index}
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.exerciseItem} onPress={() => onSelect(item)}>
                        <View style={styles.exerciseIcon}>
                            <Text style={{ fontSize: 18 }}>{item.name[0]}</Text>
                            {/* Placeholder Icon wenn kein Bild */}
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.exerciseName}>{item.name}</Text>
                            <Text style={styles.exerciseMeta}>{item.muscle} • {item.equipment}</Text>
                            {item.custom && <Text style={{ color: COLORS.primary, fontSize: 10 }}>Eigene</Text>}
                        </View>
                        <Feather name="plus-circle" size={24} color={COLORS.primary} />
                    </TouchableOpacity>
                )}
                contentContainerStyle={{ paddingBottom: 20 }}
            />
        </View>
    );

    const renderCreate = () => (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
            <Text style={styles.label}>Name der Übung</Text>
            <TextInput
                style={styles.input}
                placeholder="z.B. Super Curls"
                placeholderTextColor={COLORS.textSec}
                value={newName}
                onChangeText={setNewName}
            />

            <Text style={styles.label}>Muskelgruppe</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {['Brust', 'Rücken', 'Beine', 'Schulter', 'Bizeps', 'Trizeps', 'Core'].map(m => (
                    <TouchableOpacity
                        key={m}
                        style={[styles.chip, newMuscle === m && styles.chipActive]}
                        onPress={() => setNewMuscle(m)}
                    >
                        <Text style={[styles.chipText, newMuscle === m && styles.chipTextActive]}>{m}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <Text style={styles.label}>Ausrüstung / Typ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {['Hantel', 'Maschine', 'Kabelzug', 'Körpergewicht', 'Langhantel'].map(eq => (
                    <TouchableOpacity
                        key={eq}
                        style={[styles.chip, newEquipment === eq && styles.chipActive]}
                        onPress={() => setNewEquipment(eq)}
                    >
                        <Text style={[styles.chipText, newEquipment === eq && styles.chipTextActive]}>{eq}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <Text style={styles.label}>Bild URL (Optional)</Text>
            <TextInput
                style={styles.input}
                placeholder="https://..."
                placeholderTextColor={COLORS.textSec}
                value={newImage}
                onChangeText={setNewImage}
            />
            {newImage ? (
                <Image source={{ uri: newImage }} style={styles.previewImage} />
            ) : null}

            <Button
                label="Übung erstellen"
                onPress={handleCreate}
                disabled={!newName}
                style={{ marginTop: 20 }}
            />
        </ScrollView>
    );

    return (
        <Modal visible={visible} animationType="slide" transparent={false}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Feather name="arrow-left" size={24} color={COLORS.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Übung hinzufügen</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Tabs */}
                <View style={styles.tabs}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'library' && styles.tabActive]}
                        onPress={() => setActiveTab('library')}
                    >
                        <Text style={[styles.tabText, activeTab === 'library' && styles.tabTextActive]}>Bibliothek</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'create' && styles.tabActive]}
                        onPress={() => setActiveTab('create')}
                    >
                        <Text style={[styles.tabText, activeTab === 'create' && styles.tabTextActive]}>Erstellen</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    {activeTab === 'library' ? renderLibrary() : renderCreate()}
                </View>

            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.surfaceLight
    },
    headerTitle: { color: COLORS.text, fontSize: 18, fontWeight: 'bold' },
    closeBtn: { padding: 8 },
    tabs: { flexDirection: 'row', padding: 16, gap: 10 },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: 8
    },
    tabActive: { backgroundColor: COLORS.primary },
    tabText: { color: COLORS.textSec, fontWeight: '600' },
    tabTextActive: { color: COLORS.bg },
    content: { flex: 1, paddingHorizontal: 16 },

    // Library Styles
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        paddingHorizontal: 12,
        height: 46,
        borderRadius: 10,
        marginBottom: 16
    },
    searchInput: { flex: 1, color: COLORS.text, fontSize: 16 },
    exerciseItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        padding: 12,
        borderRadius: 12,
        marginBottom: 8
    },
    exerciseIcon: {
        width: 40, height: 40,
        backgroundColor: COLORS.surfaceLight,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
    },
    exerciseName: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
    exerciseMeta: { color: COLORS.textSec, fontSize: 12 },

    // Create Styles
    label: { color: COLORS.textSec, fontSize: 14, marginBottom: 8, marginTop: 16 },
    input: {
        backgroundColor: COLORS.surface,
        color: COLORS.text,
        paddingHorizontal: 12,
        height: 46,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight
    },
    chipScroll: { flexDirection: 'row', marginBottom: 8 },
    chip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.surface,
        marginRight: 8,
        borderWidth: 1,
        borderColor: COLORS.surfaceLight
    },
    chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    chipText: { color: COLORS.textSec, fontSize: 13 },
    chipTextActive: { color: COLORS.bg },
    previewImage: { width: '100%', height: 200, borderRadius: 12, marginTop: 10 }
});

export default ExerciseSelectorModal;
