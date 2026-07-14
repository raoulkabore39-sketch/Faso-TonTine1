import { Text, ScrollView, StyleSheet } from 'react-native';

export default function PrivacyScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      <Text style={styles.mainTitle}>Conditions Générales d'Utilisation</Text>
      
      {/* Section 1 */}
      <Text style={styles.sectionTitle}>1. Acceptation des conditions</Text>
      <Text style={styles.bodyText}>
        En vous inscrivant et en utilisant cette application, vous acceptez pleinement et sans réserve nos conditions d'utilisation ainsi que nos tarifs.
      </Text>

      {/* Section 2 (Très important car tu utilises CinetPay) */}
      <Text style={styles.sectionTitle}>2. Paiements et Abonnements</Text>
      <Text style={styles.bodyText}>
               Les paiements sur l'application sont sécurisés et traités par notre partenaire .Tout abonnement souscrit (Premium ou autre) est dû et ne pourra faire l'objet d'un remboursement une fois activé.
      </Text>

      {/* Section 3 */}
      <Text style={styles.sectionTitle}>3. Utilisation des données</Text>
      <Text style={styles.bodyText}>
        Nous collectons uniquement les informations nécessaires au bon fonctionnement de vos tontines et de votre profil. Vos données ne seront jamais vendues à des tiers.
      </Text>
      {/* Section 4 */}
      <Text style={styles.sectionTitle}>RECAPITULATIF </Text>
      <Text style={styles.bodyText}>
        Merci pour votre confiance. En utilisant notre application .Merci por l'achat sur chariow .
      </Text>


    </ScrollView>
  );
}

// Le design pour que ce soit agréable à lire
const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#ffffff',
    paddingBottom: 40, // Donne un peu d'espace en bas pour ne pas coller au bord
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#111',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 8,
    color: '#007AFF', // Une couleur bleue pour repérer les titres de sections
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 22, // Augmente l'espace entre les lignes pour que ce soit plus lisible
    color: '#444',
  },
}); 