// SmsParser.js
export const parsePaymentSMS = (messageBody, sender) => {
  let amount = null;
  let senderPhone = null;
  let transactionId = null;

  const text = messageBody.toLowerCase();

  // 1. Logique pour ORANGE MONEY (Exemple de format du Burkina)
  if (sender.includes('OrangeMoney') || sender.includes('Maxit')) {
    // Extrait le montant: "reçu 5000 fcfa"
    const amountMatch = text.match(/re[cç]u\s+([\d\s]+)\s*fcfa/);
    if (amountMatch) amount = parseInt(amountMatch[1].replace(/\s/g, ''), 10);

    // Extrait le numéro: "de 70123456"
    const phoneMatch = text.match(/de\s+(?:226)?([567][0-9]{7})/);
    if (phoneMatch) senderPhone = phoneMatch[1];

    // Extrait l'ID de transaction: "txn: id12345"
    const txMatch = text.match(/tx\s*id\s*:\s*([a-zA-Z0-9]+)/) || text.match(/trans\s*id\s*:\s*([a-zA-Z0-9]+)/);
    if (txMatch) transactionId = txMatch[1];
  }

  // 2. Logique pour MOOV MONEY
  else if (sender.includes('MoovMoney')) {
    const amountMatch = text.match(/montant\s*:\s*([\d\s]+)\s*fcfa/);
    if (amountMatch) amount = parseInt(amountMatch[1].replace(/\s/g, ''), 10);

    const phoneMatch = text.match(/du\s+(?:226)?([567][0-9]{7})/);
    if (phoneMatch) senderPhone = phoneMatch[1];

    const txMatch = text.match(/ref\s*:\s*([a-zA-Z0-9]+)/);
    if (txMatch) transactionId = txMatch[1];
  }

  return { amount, senderPhone, transactionId };
};