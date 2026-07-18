import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { parsePaymentSMS } from './SmsParser';


export const supabase = createClient(...)
export const usePaymentListener = () => {
  const [loading, setLoading] = useState(false);

  const validerPaiement = async (smsColle: string, montantChoisi: number, typeAbo: 'annuel' | 'vie') => {
    setLoading(true)
    
    const { amount, transactionId } = parsePaymentSMS(smsColle)

    
    if(amount !== montantChoisi) {
      setLoading(false)
      return { success: false, error: Montant incorrect. Doit être ${montantChoisi} FCFA }
    }

    
    const { data: { session } } = await supabase.auth.getSession()
    if(!session) {
      setLoading(false)
      return { success: false, error: "Connecte-toi d'abord" }
    }

    
    const { data: dejaUtilise } = await supabase.from('paiements').select('id').eq('transaction_id', transactionId).single()
    if(dejaUtilise) {
      setLoading(false)
      return { success: false, error: "Ce SMS a déjà été utilisé" }
    }

    
    const dateFin = new Date()
    if(typeAbo === 'annuel') {
      dateFin.setFullYear(dateFin.getFullYear() + 1) 
    } else {
      dateFin.setFullYear(dateFin.getFullYear() + 100) 
    }

    
    await supabase.from('paiements').insert({
      user_id: session.user.id,
      montant: montantChoisi,
      type_abonnement: typeAbo,
      statut: 'paye',
      transaction_id: transactionId
    })

    await supabase.from('profiles').update({
      abonnement_actif: true,
      type_abonnement: typeAbo,
      date_fin_abonnement: dateFin.toISOString()
    }).eq('id', session.user.id)

    setLoading(false)
    return { success: true }
  }

  const creerDemandePaiement = async (montant: number) => {
    const { data: { session } } = await supabase.auth.getSession()
    if(!session) return alert("Connecte-toi d'abord")
    
    await supabase.from('paiements').insert({
      user_id: session.user.id, 
      montant: montant, 
      statut: 'en_attente'
    })
    
    alert(`1. Envoie ${montant} FCFA sur le ${NUMERO_PAIEMENT}\n2. Colle le SMS ici`)
  }

  return { creerDemandePaiement, validerPaiement, loading }
}