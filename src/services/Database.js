import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

let db = null;
if (Platform.OS !== 'web') {
    db = SQLite.openDatabase('gym_app.db');
}

export class Database {
    static init() {
        if (Platform.OS === 'web') {
            console.log("DB: Web mode active (no persistent SQLite)");
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            db.transaction(tx => {
                // Users Table
                tx.executeSql(
                    `CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY NOT NULL,
            name TEXT,
            height REAL,
            weight REAL,
            goals TEXT
          );`
                );

                // Foods Table (Stammdaten)
                tx.executeSql(
                    `CREATE TABLE IF NOT EXISTS food_items (
            id INTEGER PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            kcal REAL,
            protein REAL,
            carbs REAL,
            fat REAL,
            micros TEXT -- JSON string for micronutrients
          );`
                );

                // Daily Logs (Format: YYYY-MM-DD ist der Key)
                tx.executeSql(
                    `CREATE TABLE IF NOT EXISTS daily_logs (
            id INTEGER PRIMARY KEY NOT NULL,
            date TEXT NOT NULL,
            type TEXT NOT NULL, -- 'food' or 'workout'
            data TEXT NOT NULL, -- JSON content details
            summary TEXT -- JSON summary (total kcal for food log, etc)
          );`
                );
            },
                (error) => {
                    console.error("DB Init Error: ", error);
                    reject(error);
                },
                () => {
                    console.log("DB Initialized successfully");
                    resolve();
                });
        });
    }

    // Generic Query Helper
    static executeSql(query, params = []) {
        if (Platform.OS === 'web') return Promise.resolve([]);

        return new Promise((resolve, reject) => {
            db.transaction(tx => {
                tx.executeSql(
                    query,
                    params,
                    (_, { rows: { _array } }) => resolve(_array),
                    (_, error) => {
                        console.error("Query Error: ", query, error);
                        reject(error);
                    }
                );
            });
        });
    }
}
