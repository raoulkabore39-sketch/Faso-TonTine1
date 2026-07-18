export const parsePaymentSMS = (messageBody) => {
  let amount = null;
  let transactionId = null;
  const text = messageBody.toLowerCase();

  // ORANGE MONEY
  if (text.includes('recu')) {
    const amountMatch = text.match(/recu\s+([\d\s]+)\s*fcfa/);
    if (amountMatch) amount = parseInt(amountMatch[1].replace(/\s/g, ''), 10);
    const txMatch = text.match(/id\s*txn\s*:\s*([a-z0-9]+)/i);
    if (txMatch) transactionId = txMatch[1].toUpperCase();
  }
  // MOOV MONEY
  else {
    const amountMatch = text.match(/([\d\s]+)\s*fcfa/);
    if (amountMatch) amount = parseInt(amountMatch[1].replace(/\s/g, ''), 10);
    const txMatch = text.match(/ref\s*:\s*([a-z0-9]+)/i);
    if (txMatch) transactionId = txMatch[1].toUpperCase();
  }
  return { amount, transactionId };
};