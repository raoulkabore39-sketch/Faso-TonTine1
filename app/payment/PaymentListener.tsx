import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { parsePaymentSMS } from './SmsParser';

// Définition d'un type strict pour nos Logs
interface LogEntry {
  id: string;
  time: string;
  text: string;
}

export default function PaymentListener() {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (text: string) => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substring(7),
      time: new Date().toLocaleTimeString(),
      text: text,
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  useEffect(() => {
    addLog("🤖 Initialisation de l'écouteur...");

    // Si on est sur le Web (navigateur), on bloque le code natif Android pour éviter les 120 erreurs
    if (Platform.OS !== 'android') {
      addLog("🖥️ Mode Web détecté : L'écoute des SMS réels est désactivée sur navigateur.");
      return;
    }

    try {
      // Import dynamique uniquement sur Android
      const SmsListener = require('react-native-android-sms-listener');

      const subscription = SmsListener.default.addListener((message: any) => {
        const originatingAddress = message?.originatingAddress;
        const body = message?.body;

        if (originatingAddress && originatingAddress.match(/OrangeMoney|MoovMoney|Maxit/i)) {
          addLog('SMS reçu de ${originatingAddress}');

          const parsed = parsePaymentSMS(body, originatingAddress);

          if (parsed && parsed.amount && parsed.senderPhone && parsed.transactionId) {
            addLog('💰 Transaction détectée : ${parsed.amount} FCFA de ${parsed.senderPhone}');
            processPayment(parsed.amount, parsed.senderPhone, parsed.transactionId);
          } else {
            addLog('⚠️ SMS reçu mais format non conforme.');
          }
        }
      });

      return () => {
        if (subscription && typeof subscription.remove === 'function') {
          subscription.remove();
        }
      };
    } catch (e: any) {
      addLog('🚨 Erreur module natif : ${e.message}');
    }
  }, []);

  const processPayment = async (amount: number, senderPhone: string, transactionId: string) => {
    addLog('⚡ Traitement requis pour ${amount} FCFA (Tx: ${transactionId}) depuis ${senderPhone}');
    
    // Simulation ou appel API Supabase sécurisé ici
    // (Mis en pause pour nettoyer tes erreurs de compilation)
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Console d'écoute des paiements SMS</Text>
      <View style={styles.console}>
        {logs.length === 0 ? (
          <Text style={styles.emptyText}>Aucun événement enregistré pour le moment.</Text>
        ) : (
          logs.map((log) => (
            <Text key={log.id} style={styles.logText}>
              [{log.time}] {log.text}
            </Text>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20 },
  title: { color: '#ffffff', fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginTop: 40 },
  console: { backgroundColor: '#000000', padding: 15, borderRadius: 8, minHeight: 300 },
  logText: { color: '#00ff00', fontFamily: 'monospace', fontSize: 13, marginBottom: 5 },
  emptyText: { color: '#666666', fontStyle: 'italic', fontSize: 13 }
});