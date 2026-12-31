/** Stand-in photos shown until Rahul uploads his own. Files live in public/samples.
 *  All are from pexels.com, free to use under the Pexels licence; `file` is the Pexels photo number. */
export type Sample = { file: string; category: string; w: number; h: number; alt_en: string; alt_hi: string; credit: string }
/** Shown in the home page frame until Rahul picks a photo in the admin page. */
export const sampleHero = '36248915'
export const samples: Sample[] = [
  {"file": "33078539", "category": "haldi", "w": 1800, "h": 1198, "alt_en": "Bride laughing with raised hands during her haldi", "alt_hi": "हल्दी की रस्म में हँसती दुल्हन", "credit": "Pexels"},
  {"file": "27960941", "category": "haldi", "w": 1440, "h": 1800, "alt_en": "Bride framed by hands covered in turmeric", "alt_hi": "हल्दी लगे हाथों के बीच मुस्कुराती दुल्हन", "credit": "Pexels"},
  {"file": "33508493", "category": "haldi", "w": 1200, "h": 1800, "alt_en": "Petals falling over a laughing bride", "alt_hi": "हँसती दुल्हन पर बरसती पंखुड़ियाँ", "credit": "Pexels"},
  {"file": "33078530", "category": "haldi", "w": 1800, "h": 1198, "alt_en": "Couple laughing together at the haldi", "alt_hi": "हल्दी में साथ हँसता जोड़ा", "credit": "Pexels"},
  {"file": "35816221", "category": "haldi", "w": 1200, "h": 1800, "alt_en": "Bride with turmeric on her face among open palms", "alt_hi": "हथेलियों के बीच हल्दी लगी दुल्हन", "credit": "Pexels"},
  {"file": "34245192", "category": "mehndi", "w": 1800, "h": 1201, "alt_en": "Hands with dark mehndi resting on purple silk", "alt_hi": "बैंगनी रेशम पर मेहंदी रचे हाथ", "credit": "Pexels"},
  {"file": "30840087", "category": "mehndi", "w": 1200, "h": 1800, "alt_en": "Mehndi-covered palms held out", "alt_hi": "मेहंदी रची हथेलियाँ", "credit": "Pexels"},
  {"file": "20838876", "category": "mehndi", "w": 1800, "h": 1200, "alt_en": "Open palm with a round mehndi pattern", "alt_hi": "गोल बूटे वाली मेहंदी", "credit": "Pexels"},
  {"file": "30868058", "category": "mehndi", "w": 1200, "h": 1800, "alt_en": "Mehndi on the bride's arms and feet", "alt_hi": "दुल्हन के हाथों और पैरों की मेहंदी", "credit": "Pexels"},
  {"file": "40994337", "category": "mehndi", "w": 1800, "h": 1200, "alt_en": "Two hands showing finished mehndi", "alt_hi": "मेहंदी रचे दोनों हाथ", "credit": "Pexels"},
  {"file": "28141934", "category": "sangeet", "w": 1800, "h": 1200, "alt_en": "Guests dancing outside a pink haveli", "alt_hi": "गुलाबी हवेली के बाहर नाचते मेहमान", "credit": "Pexels"},
  {"file": "35328204", "category": "sangeet", "w": 1200, "h": 1800, "alt_en": "Woman in a yellow lehenga dancing under a tent", "alt_hi": "पंडाल में पीले लहँगे में नाचती महिला", "credit": "Pexels"},
  {"file": "26558731", "category": "sangeet", "w": 1800, "h": 1200, "alt_en": "Couple dancing under string lights", "alt_hi": "रोशनी की लड़ियों के नीचे नाचता जोड़ा", "credit": "Pexels"},
  {"file": "28210860", "category": "wedding", "w": 1800, "h": 1200, "alt_en": "Groom and bride seated for the ceremony with family around them", "alt_hi": "परिवार के बीच विवाह की रस्म में वर-वधू", "credit": "Pexels"},
  {"file": "36248915", "category": "wedding", "w": 1201, "h": 1800, "alt_en": "Bride and groom with foreheads touching under hanging lights", "alt_hi": "रोशनी के नीचे माथा मिलाए वर-वधू", "credit": "Pexels"},
  {"file": "38773207", "category": "wedding", "w": 1800, "h": 1200, "alt_en": "Offering being poured into the sacred fire", "alt_hi": "पवित्र अग्नि में आहुति", "credit": "Pexels"},
  {"file": "12968714", "category": "wedding", "w": 1200, "h": 1800, "alt_en": "Bride and groom sitting beside the havan", "alt_hi": "हवन के पास बैठे वर-वधू", "credit": "Pexels"},
  {"file": "7669987", "category": "wedding", "w": 1800, "h": 1200, "alt_en": "Flowers thrown over the couple at the wedding", "alt_hi": "जोड़े पर फूलों की वर्षा", "credit": "Pexels"},
  {"file": "41767047", "category": "wedding", "w": 1200, "h": 1800, "alt_en": "Bride leaning on the groom, both in garlands", "alt_hi": "वरमाला पहने वर के कंधे पर वधू", "credit": "Pexels"},
  {"file": "35635687", "category": "reception", "w": 1800, "h": 1202, "alt_en": "Couple close together at their reception", "alt_hi": "रिसेप्शन में साथ खड़ा जोड़ा", "credit": "Pexels"},
  {"file": "41392799", "category": "reception", "w": 1200, "h": 1800, "alt_en": "Bride turning under a chandelier", "alt_hi": "झूमर के नीचे घूमती दुल्हन", "credit": "Pexels"},
  {"file": "35635700", "category": "reception", "w": 1800, "h": 1202, "alt_en": "Couple in the dark under warm lights", "alt_hi": "रात की रोशनी में जोड़ा", "credit": "Pexels"},
  {"file": "29545408", "category": "pre-wedding", "w": 1800, "h": 1200, "alt_en": "Couple holding hands among tall trees", "alt_hi": "पेड़ों के बीच हाथ थामे जोड़ा", "credit": "Pexels"},
  {"file": "36817131", "category": "pre-wedding", "w": 1350, "h": 1800, "alt_en": "Couple laughing with heads together", "alt_hi": "सिर मिलाकर हँसता जोड़ा", "credit": "Pexels"},
  {"file": "32878576", "category": "pre-wedding", "w": 1800, "h": 1200, "alt_en": "Couple standing on a green lane", "alt_hi": "हरी-भरी राह पर जोड़ा", "credit": "Pexels"},
  {"file": "36683116", "category": "pre-wedding", "w": 1385, "h": 1800, "alt_en": "Woman resting on her partner's shoulder", "alt_hi": "साथी के कंधे पर सिर रखे युवती", "credit": "Pexels"},
]
