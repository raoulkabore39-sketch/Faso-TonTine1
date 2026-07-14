import { Text, ScrollView, StyleSheet } from 'react-native';

export default function HelpScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Aide et Assistance</Text>
      <Text style={styles.text}>Besoin d'aide ? Contactez notre support technique à tout moment via l'application.</Text>
      {/* Tu peux ajouter ton numéro de téléphone ou email ici */}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 15 },
  text: { fontSize: 16, color: '#555' }
});