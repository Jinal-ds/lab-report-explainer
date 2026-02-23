export interface TermDefinition {
    simple_explanation: string;
    emoji: string;
}

export const MEDICAL_DICTIONARY: Record<string, { en: TermDefinition; hi: TermDefinition }> = {
    "Hemoglobin": {
        en: { simple_explanation: "Protein in red blood cells that carries oxygen.", emoji: "🩸" },
        hi: { simple_explanation: "लाल रक्त कोशिकाओं में पाया जाने वाला प्रोटीन जो ऑक्सीजन ले जाता है।", emoji: "🩸" }
    },
    "RBC Count": {
        en: { simple_explanation: "Number of red blood cells; they carry oxygen to your body.", emoji: "🔴" },
        hi: { simple_explanation: "लाल रक्त कोशिकाओं की संख्या; ये शरीर में ऑक्सीजन पहुँचाती हैं।", emoji: "🔴" }
    },
    "WBC Count": {
        en: { simple_explanation: "White blood cells fight infections and protect your body.", emoji: "🛡️" },
        hi: { simple_explanation: "सफेद रक्त कोशिकाएं संक्रमण से लड़ती हैं और शरीर की रक्षा करती हैं।", emoji: "🛡️" }
    },
    "Platelet Count": {
        en: { simple_explanation: "Cells that help blood clot to stop bleeding.", emoji: "🩹" },
        hi: { simple_explanation: "कोशिकाएं जो रक्त का थक्का जमाने और रक्तस्राव रोकने में मदद करती हैं।", emoji: "🩹" }
    },
    "Neutrophils": {
        en: { simple_explanation: "First responders of your immune system that fight bacteria.", emoji: "⚔️" },
        hi: { simple_explanation: "प्रतिरक्षा प्रणाली के सिपाही जो बैक्टीरिया से लड़ते हैं।", emoji: "⚔️" }
    },
    "Lymphocytes": {
        en: { simple_explanation: "White blood cells that fight viruses and make antibodies.", emoji: "🦠" },
        hi: { simple_explanation: "सफेद रक्त कोशिकाएं जो वायरस से लड़ती हैं और एंटीबॉडी बनाती हैं।", emoji: "🦠" }
    },
    "Monocytes": {
        en: { simple_explanation: "White blood cells that clean up dead cells in the body.", emoji: "🧹" },
        hi: { simple_explanation: "सफेद रक्त कोशिकाएं जो शरीर में मृत कोशिकाओं को साफ करती हैं।", emoji: "🧹" }
    },
    "Eosinophils": {
        en: { simple_explanation: "White blood cells that fight parasites and allergies.", emoji: "🤧" },
        hi: { simple_explanation: "सफेद रक्त कोशिकाएं जो परजीवी और एलर्जी से लड़ती हैं।", emoji: "🤧" }
    },
    "Basophils": {
        en: { simple_explanation: "White blood cells involved in allergic reactions.", emoji: "⚠️" },
        hi: { simple_explanation: "सफेद रक्त कोशिकाएं जो एलर्जी प्रतिक्रियाओं में शामिल होती हैं।", emoji: "⚠️" }
    },
    "PCV": {
        en: { simple_explanation: "Packed Cell Volume; percentage of blood made of red cells.", emoji: "📊" },
        hi: { simple_explanation: "रक्त में लाल कोशिकाओं का प्रतिशत मात्रा।", emoji: "📊" }
    },
    "MCV": {
        en: { simple_explanation: "Average size of your red blood cells.", emoji: "📏" },
        hi: { simple_explanation: "आपकी लाल रक्त कोशिकाओं का औसत आकार।", emoji: "📏" }
    },
    "MCH": {
        en: { simple_explanation: "Average amount of hemoglobin in each red blood cell.", emoji: "⚖️" },
        hi: { simple_explanation: "प्रत्येक लाल रक्त कोशिका में हीमोग्लोबिन की औसत मात्रा।", emoji: "⚖️" }
    },
    "MCHC": {
        en: { simple_explanation: "Concentration of hemoglobin in a given volume of red blood cells.", emoji: "🧪" },
        hi: { simple_explanation: "लाल रक्त कोशिकाओं में हीमोग्लोबिन की सांद्रता।", emoji: "🧪" }
    },
    "RDW": {
        en: { simple_explanation: "Variation in size of your red blood cells.", emoji: "📈" },
        hi: { simple_explanation: "लाल रक्त कोशिकाओं के आकार में भिन्नता।", emoji: "📈" }
    },
    "Glucose": {
        en: { simple_explanation: "Sugar level in your blood; energy source for the body.", emoji: "🍬" },
        hi: { simple_explanation: "रक्त में शर्करा का स्तर; शरीर के लिए ऊर्जा स्रोत।", emoji: "🍬" }
    },
    "Creatinine": {
        en: { simple_explanation: "Waste product filtered by kidneys; checks kidney health.", emoji: "🚽" },
        hi: { simple_explanation: "गुर्दे द्वारा फिल्टर किया गया अपशिष्ट उत्पाद; गुर्दे की सेहत बताता है।", emoji: "🚽" }
    },
    "Total Cholesterol": {
        en: { simple_explanation: "Total amount of fat in your blood.", emoji: "🍔" },
        hi: { simple_explanation: "रक्त में वसा (कोलेस्ट्रॉल) की कुल मात्रा।", emoji: "🍔" }
    },
    "Triglycerides": {
        en: { simple_explanation: "Type of fat in blood; high levels increase heart risk.", emoji: "🥓" },
        hi: { simple_explanation: "रक्त में एक प्रकार की वसा; उच्च स्तर से हृदय रोग का खतरा बढ़ता है।", emoji: "🥓" }
    },
    "HDL Cholesterol": {
        en: { simple_explanation: "Good cholesterol that protects your heart.", emoji: "😇" },
        hi: { simple_explanation: "अच्छा कोलेस्ट्रॉल जो आपके दिल की रक्षा करता है।", emoji: "😇" }
    },
    "LDL Cholesterol": {
        en: { simple_explanation: "Bad cholesterol that can clog arteries.", emoji: "😈" },
        hi: { simple_explanation: "बुरा कोलेस्ट्रॉल जो धमनियों को ब्लॉक कर सकता है।", emoji: "😈" }
    },
    "Bilirubin": {
        en: { simple_explanation: "Yellow substance made during breakdown of red blood cells; liver check.", emoji: "💛" },
        hi: { simple_explanation: "लाल रक्त कोशिकाओं के टूटने से बनने वाला पीला पदार्थ; लीवर की जांच।", emoji: "💛" }
    },
    "SGOT / AST": {
        en: { simple_explanation: "Enzyme found in liver and heart; high levels mean damage.", emoji: "💔" },
        hi: { simple_explanation: "लीवर और दिल में पाया जाने वाला एंजाइम; उच्च स्तर क्षति का संकेत है।", emoji: "💔" }
    },
    "SGPT / ALT": {
        en: { simple_explanation: "Liver enzyme; high levels indicate liver problem.", emoji: "🥃" },
        hi: { simple_explanation: "लीवर एंजाइम; उच्च स्तर लीवर की समस्या का संकेत है।", emoji: "🥃" }
    },
    "Alkaline Phosphatase": {
        en: { simple_explanation: "Enzyme related to liver and bone health.", emoji: "🦴" },
        hi: { simple_explanation: "लीवर और हड्डियों के स्वास्थ्य से संबंधित एंजाइम।", emoji: "🦴" }
    },
    "T3": {
        en: { simple_explanation: "Active thyroid hormone affecting metabolism.", emoji: "⚡" },
        hi: { simple_explanation: "सक्रिय थायराइड हार्मोन जो चयापचय को प्रभावित करता है।", emoji: "⚡" }
    },
    "T4": {
        en: { simple_explanation: "Main thyroid hormone produced by the thyroid gland.", emoji: "🦋" },
        hi: { simple_explanation: "थायराइड ग्रंथि द्वारा निर्मित मुख्य हार्मोन।", emoji: "🦋" }
    },
    "TSH": {
        en: { simple_explanation: "Hormone that controls thyroid gland function.", emoji: "🎛️" },
        hi: { simple_explanation: "हार्मोन जो थायराइड ग्रंथि के कार्य को नियंत्रित करता है।", emoji: "🎛️" }
    },
    "Hematocrit": {
        en: { simple_explanation: "Percentage of red blood cells in your blood.", emoji: "🩸" },
        hi: { simple_explanation: "रक्त में लाल रक्त कोशिकाओं का प्रतिशत।", emoji: "🩸" }
    },
    "ESR": {
        en: { simple_explanation: "Rate at which red blood cells settle; indicates inflammation.", emoji: "🔥" },
        hi: { simple_explanation: "सूजन या संक्रमण का पता लगाने वाला टेस्ट।", emoji: "🔥" }
    },
    "Total Protein": {
        en: { simple_explanation: "Total amount of protein in your blood.", emoji: "💪" },
        hi: { simple_explanation: "रक्त में प्रोटीन की कुल मात्रा।", emoji: "💪" }
    },
    "Albumin": {
        en: { simple_explanation: "Protein made by liver; keeps fluid in bloodstream.", emoji: "💧" },
        hi: { simple_explanation: "लीवर द्वारा बनाया गया प्रोटीन; यह रक्त वाहिकाओं में तरल बनाए रखता है।", emoji: "💧" }
    },
    "Globulin": {
        en: { simple_explanation: "Proteins that help fight infection.", emoji: "🛡️" },
        hi: { simple_explanation: "प्रोटीन जो संक्रमण से लड़ने में मदद करते हैं।", emoji: "🛡️" }
    },
    "Fasting Glucose": {
        en: { simple_explanation: "Blood sugar level after not eating for 8+ hours.", emoji: "🚫🍬" },
        hi: { simple_explanation: "8+ घंटे खाली पेट रहने के बाद रक्त शर्करा का स्तर।", emoji: "🚫🍬" }
    },
    "HbA1c": {
        en: { simple_explanation: "Average blood sugar level over the past 2-3 months.", emoji: "📅" },
        hi: { simple_explanation: "पिछले 2-3 महीनों का औसत रक्त शर्करा स्तर।", emoji: "📅" }
    },
    "Urea": {
        en: { simple_explanation: "Waste product from protein breakdown; kidney check.", emoji: "🚽" },
        hi: { simple_explanation: "प्रोटीन टूटने से बना अपशिष्ट; गुर्दे की जांच।", emoji: "🚽" }
    },
    "Uric Acid": {
        en: { simple_explanation: "Waste product; high levels can cause gout/stones.", emoji: "💎" },
        hi: { simple_explanation: "अपशिष्ट उत्पाद; उच्च स्तर से गाउट या पथरी हो सकती है।", emoji: "💎" }
    },
    "Sodium": {
        en: { simple_explanation: "Electrolyte that balances water and nerves.", emoji: "🧂" },
        hi: { simple_explanation: "इलेक्ट्रोलाइट जो पानी और तंत्रिकाओं को संतुलित करता है।", emoji: "🧂" }
    },
    "Potassium": {
        en: { simple_explanation: "Electrolyte vital for heart and muscle function.", emoji: "🍌" },
        hi: { simple_explanation: "इलेक्ट्रोलाइट जो दिल और मांसपेशियों के लिए महत्वपूर्ण है।", emoji: "🍌" }
    },
    "Calcium": {
        en: { simple_explanation: "Mineral vital for bones, muscles, and nerves.", emoji: "🥛" },
        hi: { simple_explanation: "खनिज जो हड्डियों, मांसपेशियों और नसों के लिए महत्वपूर्ण है।", emoji: "🥛" }
    },
    "Iron": {
        en: { simple_explanation: "Mineral needed to make hemoglobin.", emoji: "🔩" },
        hi: { simple_explanation: "हीमोग्लोबिन बनाने के लिए जरूरी खनिज।", emoji: "🔩" }
    },
    "Vitamin D": {
        en: { simple_explanation: "Vitamin that helps absorb calcium for bones.", emoji: "☀️" },
        hi: { simple_explanation: "विटामिन जो हड्डियों के लिए कैल्शियम सोखने में मदद करता है।", emoji: "☀️" }
    },
    "Vitamin B12": {
        en: { simple_explanation: "Vitamin for nerve health and blood cells.", emoji: "🧠" },
        hi: { simple_explanation: "नसों की सेहत और रक्त कोशिकाओं के लिए विटामिन।", emoji: "🧠" }
    },
    "MPV": {
        en: { simple_explanation: "Mean Platelet Volume — average size of your platelets.", emoji: "📐" },
        hi: { simple_explanation: "प्लेटलेट्स का औसत आकार।", emoji: "📐" }
    },
    "Packed Cell Volume": {
        en: { simple_explanation: "Percentage of blood that is made up of red blood cells.", emoji: "📊" },
        hi: { simple_explanation: "रक्त में लाल रक्त कोशिकाओं का प्रतिशत।", emoji: "📊" }
    },
    "Total Leucocyte Count": {
        en: { simple_explanation: "Total number of white blood cells that fight infections.", emoji: "🛡️" },
        hi: { simple_explanation: "संक्रमण से लड़ने वाली सफेद रक्त कोशिकाओं की कुल संख्या।", emoji: "🛡️" }
    },
    "HDL": {
        en: { simple_explanation: "Good cholesterol that protects your heart.", emoji: "😇" },
        hi: { simple_explanation: "अच्छा कोलेस्ट्रॉल जो आपके दिल की रक्षा करता है।", emoji: "😇" }
    },
    "LDL": {
        en: { simple_explanation: "Bad cholesterol that can clog arteries.", emoji: "😈" },
        hi: { simple_explanation: "बुरा कोलेस्ट्रॉल जो धमनियों को ब्लॉक कर सकता है।", emoji: "😈" }
    },
    "VLDL": {
        en: { simple_explanation: "Very low-density lipoprotein; carries triglycerides in blood.", emoji: "🧬" },
        hi: { simple_explanation: "रक्त में ट्राइग्लिसराइड ले जाने वाला लिपोप्रोटीन।", emoji: "🧬" }
    }
};
