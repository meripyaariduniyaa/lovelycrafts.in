export function fallbackReply(text, contactEmail) {
  const normalized = text.toLowerCase();
  if (/order|payment|paid|missing|not received|not arrived|has not arrived|hasn't arrived|did not arrive|didn't arrive|refund|पैसे|लिंक नहीं|नहीं मिला|नहीं आई|पेमेंट|ऑर्डर/.test(normalized)) {
    return `I can help with general guidance, but I can’t look up orders or private gifts here. Check your inbox and spam folder for the gift link. If it still hasn’t arrived or a payment looks wrong, contact us at ${contactEmail} or visit /contact with your Order ID.`;
  }
  if (/price|cost|कितना|कीमत|दाम/.test(normalized)) {
    return 'The cards below show current prices for a few available experiences. Tell me the occasion if you would like help narrowing them down.';
  }
  if (/birthday|जन्मदिन|बर्थडे/.test(normalized)) {
    return 'For a birthday, Virtual Birthday Bash brings balloon messages, a memory gallery, and a birthday letter together. Who are you celebrating?';
  }
  if (/anniversary|वर्षगांठ|सालगिरह/.test(normalized)) {
    return 'For an anniversary, Anniversary Special turns shared dates and memories into a timeline, countdown, and letter. What kind of moment are you celebrating?';
  }
  if (/sorry|apolog|माफ़ी|माफी/.test(normalized)) {
    return 'For an apology, I’m Sorry gives you space for a personal letter, shared photos, and a forgiveness moment. Is it for a partner, friend, or family member?';
  }
  if (/miss you|long.distance|दूर|याद आ/.test(normalized)) {
    return 'For someone far away, I Miss You brings together memory tapes, photos, and a letter. Would you like to see what the experience includes?';
  }
  if (/girlfriend|boyfriend|partner|proposal|romance|प्रपोज|प्यार|पार्टनर/.test(normalized)) {
    return 'For a proposal or romantic confession, The Perfect Proposal pairs a playful yes/no moment with memory photos and a love letter. Would you like to see it?';
  }
  if (/personal|photo|कस्टम|अपना/.test(normalized)) {
    return 'You can personalise an experience with details and photos. Tell me the occasion, and I’ll help you find one that fits.';
  }
  return 'Tell me who the gift is for and what you’re celebrating. I can help you choose a birthday, anniversary, proposal, apology, or long-distance experience.';
}
