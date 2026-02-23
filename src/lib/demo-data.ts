import { AnalysisResult } from './types';

export const SAMPLE_CBC_REPORT = `COMPLETE BLOOD COUNT (CBC) REPORT
Patient: Demo Patient
Date: 14-Feb-2026
Lab: City Diagnostics, Mumbai

Test                 Result      Unit        Normal Range
-------------------------------------------------------
Hemoglobin           11.2        g/dL        13.0 - 17.0
RBC Count            4.1         million/μL  4.5 - 5.5
WBC Count            12500       /μL         4000 - 11000
Platelet Count       280000      /μL         150000 - 400000
Hematocrit (PCV)     33.8        %           40.0 - 50.0
MCV                  82.4        fL          80.0 - 100.0
MCH                  27.3        pg          27.0 - 31.0
MCHC                 33.1        g/dL        32.0 - 36.0
RDW                  15.8        %           11.5 - 14.5
Neutrophils          72          %           40 - 70
Lymphocytes          18          %           20 - 40
Monocytes            6           %           2 - 8
Eosinophils          3           %           1 - 6
Basophils            1           %           0 - 2
ESR                  28          mm/hr       0 - 15`;

export const SAMPLE_LFT_REPORT = `LIVER FUNCTION TEST (LFT) REPORT
Patient: Demo Patient
Date: 14-Feb-2026

Test                   Result    Unit      Normal Range
-------------------------------------------------------
Total Bilirubin        1.8       mg/dL     0.1 - 1.2
Direct Bilirubin       0.6       mg/dL     0.0 - 0.3
SGOT (AST)             52        U/L       10 - 40
SGPT (ALT)             68        U/L       7 - 56
Alkaline Phosphatase   95        U/L       44 - 147
Total Protein          7.2       g/dL      6.0 - 8.3
Albumin                3.8       g/dL      3.5 - 5.5
Globulin               3.4       g/dL      2.0 - 3.5`;

export const DEMO_CBC_RESULT: AnalysisResult = {
    id: 'demo-cbc',
    timestamp: new Date().toISOString(),
    language: 'en',
    reportType: 'Complete Blood Count (CBC)',
    explanation: `Your Complete Blood Count (CBC) report shows a few values that need attention:\n\n**Low Hemoglobin (11.2 g/dL):** Your hemoglobin is below the normal range (13.0–17.0 g/dL). This means your blood is carrying less oxygen than ideal. This is commonly seen in iron-deficiency anemia, which is very common in India. You may feel tired, weak, or short of breath.\n\n**High WBC Count (12,500/μL):** Your white blood cell count is slightly above normal (4,000–11,000/μL). This could indicate your body is fighting an infection, or it could be due to stress or inflammation. If you've had a recent cold or fever, this is expected.\n\n**Low Hematocrit (33.8%):** This is below the normal range (40–50%) and is consistent with the low hemoglobin finding. Together, these suggest mild anemia.\n\n**High RDW (15.8%):** Your Red Cell Distribution Width is slightly elevated (normal: 11.5–14.5%), which means your red blood cells vary more in size than usual. This can be an early sign of iron or vitamin B12 deficiency.\n\n**High ESR (28 mm/hr):** Your Erythrocyte Sedimentation Rate is elevated (normal: 0–15 mm/hr), suggesting there may be some inflammation in your body.\n\n**Normal values:** Your platelet count, MCV, MCH, MCHC, and differential counts (monocytes, eosinophils, basophils) are all within healthy ranges ✅`,
    labValues: [
        { name: 'Hemoglobin', value: 11.2, unit: 'g/dL', normalMin: 13.0, normalMax: 17.0, flag: 'low' },
        { name: 'RBC Count', value: 4.1, unit: 'million/μL', normalMin: 4.5, normalMax: 5.5, flag: 'low' },
        { name: 'WBC Count', value: 12500, unit: '/μL', normalMin: 4000, normalMax: 11000, flag: 'high' },
        { name: 'Platelet Count', value: 280000, unit: '/μL', normalMin: 150000, normalMax: 400000, flag: 'normal' },
        { name: 'Hematocrit', value: 33.8, unit: '%', normalMin: 40.0, normalMax: 50.0, flag: 'low' },
        { name: 'MCV', value: 82.4, unit: 'fL', normalMin: 80.0, normalMax: 100.0, flag: 'normal' },
        { name: 'MCH', value: 27.3, unit: 'pg', normalMin: 27.0, normalMax: 31.0, flag: 'normal' },
        { name: 'MCHC', value: 33.1, unit: 'g/dL', normalMin: 32.0, normalMax: 36.0, flag: 'normal' },
        { name: 'RDW', value: 15.8, unit: '%', normalMin: 11.5, normalMax: 14.5, flag: 'high' },
        { name: 'Neutrophils', value: 72, unit: '%', normalMin: 40, normalMax: 70, flag: 'high' },
        { name: 'Lymphocytes', value: 18, unit: '%', normalMin: 20, normalMax: 40, flag: 'low' },
        { name: 'Monocytes', value: 6, unit: '%', normalMin: 2, normalMax: 8, flag: 'normal' },
        { name: 'Eosinophils', value: 3, unit: '%', normalMin: 1, normalMax: 6, flag: 'normal' },
        { name: 'Basophils', value: 1, unit: '%', normalMin: 0, normalMax: 2, flag: 'normal' },
        { name: 'ESR', value: 28, unit: 'mm/hr', normalMin: 0, normalMax: 15, flag: 'high' },
    ],
    flags: [
        { status: 'low', test: 'Hemoglobin', message: 'Low hemoglobin — possible iron-deficiency anemia. Include iron-rich foods like spinach, jaggery, and pomegranate.', messageHi: 'हीमोग्लोबिन कम है — संभावित आयरन की कमी से एनीमिया। पालक, गुड़ और अनार जैसे आयरन युक्त खाद्य पदार्थ शामिल करें।' },
        { status: 'low', test: 'RBC Count', message: 'RBC count is below normal — fewer red blood cells than expected.', messageHi: 'RBC काउंट सामान्य से कम है — लाल रक्त कोशिकाएं अपेक्षा से कम हैं।' },
        { status: 'high', test: 'WBC Count', message: 'Elevated WBC — your body may be fighting an infection or inflammation.', messageHi: 'WBC बढ़ा हुआ है — आपका शरीर संक्रमण या सूजन से लड़ रहा हो सकता है।' },
        { status: 'low', test: 'Hematocrit', message: 'Low hematocrit — consistent with anemia finding.', messageHi: 'हेमेटोक्रिट कम है — एनीमिया के निष्कर्ष के अनुरूप।' },
        { status: 'high', test: 'RDW', message: 'Elevated RDW — red blood cells vary in size, may indicate nutritional deficiency.', messageHi: 'RDW बढ़ा हुआ है — लाल रक्त कोशिकाओं के आकार में भिन्नता, पोषण की कमी का संकेत हो सकता है।' },
        { status: 'high', test: 'ESR', message: 'High ESR — indicates inflammation somewhere in the body.', messageHi: 'ESR बढ़ा हुआ है — शरीर में कहीं सूजन का संकेत।' },
    ],
    advice: '🩺 **Recommended Actions:**\n\n1. **Consult a doctor** about your low hemoglobin and anemia indicators. A simple iron supplement may help.\n2. **Get a follow-up** WBC test in 2 weeks if you\'ve not had a recent infection.\n3. **Diet:** Increase iron-rich foods — spinach (palak), beetroot, pomegranate, dates, and jaggery (gud).\n4. **Vitamin B12** test recommended to rule out B12 deficiency (common in vegetarian diets).\n5. **Retest in 4-6 weeks** after starting supplements to track improvement.',
    adviceHi: '🩺 **अनुशंसित कार्य:**\n\n1. **डॉक्टर से परामर्श करें** कम हीमोग्लोबिन और एनीमिया संकेतकों के बारे में। साधारण आयरन सप्लीमेंट मदद कर सकता है।\n2. **फॉलो-अप** WBC टेस्ट 2 सप्ताह में करें अगर हाल ही में कोई संक्रमण नहीं हुआ है।\n3. **आहार:** आयरन युक्त खाद्य पदार्थ बढ़ाएं — पालक, चुकंदर, अनार, खजूर, और गुड़।\n4. **विटामिन B12** टेस्ट की सिफारिश B12 की कमी को दूर करने के लिए (शाकाहारी भोजन में आम)।\n5. **4-6 सप्ताह में पुनः परीक्षण** सप्लीमेंट शुरू करने के बाद सुधार को ट्रैक करने के लिए।',
    riskScore: 42,
};

export const DEMO_CBC_RESULT_HI: AnalysisResult = {
    ...DEMO_CBC_RESULT,
    id: 'demo-cbc-hi',
    language: 'hi',
    explanation: `आपकी पूर्ण रक्त गणना (CBC) रिपोर्ट में कुछ मान हैं जिन पर ध्यान देने की आवश्यकता है:\n\n**कम हीमोग्लोबिन (11.2 g/dL):** आपका हीमोग्लोबिन सामान्य सीमा (13.0-17.0 g/dL) से नीचे है। इसका मतलब है कि आपका रक्त सामान्य से कम ऑक्सीजन ले जा रहा है। यह आमतौर पर आयरन की कमी से होने वाले एनीमिया में देखा जाता है, जो भारत में बहुत आम है। आपको थकान, कमजोरी या सांस की तकलीफ महसूस हो सकती है।\n\n**उच्च WBC काउंट (12,500/μL):** आपकी श्वेत रक्त कोशिका गणना सामान्य से थोड़ी अधिक है (4,000-11,000/μL)। यह संकेत कर सकता है कि आपका शरीर किसी संक्रमण से लड़ रहा है।\n\n**कम हेमेटोक्रिट (33.8%):** यह सामान्य सीमा (40-50%) से नीचे है और कम हीमोग्लोबिन के निष्कर्ष के अनुरूप है।\n\n**उच्च RDW (15.8%):** आपकी लाल कोशिका वितरण चौड़ाई थोड़ी बढ़ी हुई है, जो आयरन या विटामिन B12 की कमी का प्रारंभिक संकेत हो सकता है।\n\n**उच्च ESR (28 mm/hr):** बढ़ा हुआ ESR शरीर में कुछ सूजन का सुझाव देता है।\n\n**सामान्य मान:** प्लेटलेट काउंट, MCV, MCH, MCHC सभी स्वस्थ सीमा में हैं ✅`,
};

export const DEMO_LFT_RESULT: AnalysisResult = {
    id: 'demo-lft',
    timestamp: new Date().toISOString(),
    language: 'en',
    reportType: 'Liver Function Test (LFT)',
    explanation: `Your Liver Function Test shows a few elevated markers:\n\n**High Total Bilirubin (1.8 mg/dL):** Above the normal range (0.1–1.2 mg/dL). Mildly elevated bilirubin can cause slight yellowing of skin/eyes. Common causes include Gilbert syndrome (harmless) or early liver stress.\n\n**High Direct Bilirubin (0.6 mg/dL):** Above normal (0.0–0.3 mg/dL). This, combined with total bilirubin elevation, suggests your liver is working harder than usual to process waste.\n\n**High SGOT/AST (52 U/L):** Slightly above normal (10–40 U/L). This liver enzyme is elevated, which could indicate mild liver stress from medications, alcohol, or fatty liver.\n\n**High SGPT/ALT (68 U/L):** Above normal (7–56 U/L). ALT is more specific to liver damage than AST. This elevation warrants monitoring.\n\n**Normal values:** Alkaline Phosphatase, Total Protein, and Albumin are all within healthy ranges ✅`,
    labValues: [
        { name: 'Total Bilirubin', value: 1.8, unit: 'mg/dL', normalMin: 0.1, normalMax: 1.2, flag: 'high' },
        { name: 'Direct Bilirubin', value: 0.6, unit: 'mg/dL', normalMin: 0.0, normalMax: 0.3, flag: 'high' },
        { name: 'SGOT (AST)', value: 52, unit: 'U/L', normalMin: 10, normalMax: 40, flag: 'high' },
        { name: 'SGPT (ALT)', value: 68, unit: 'U/L', normalMin: 7, normalMax: 56, flag: 'high' },
        { name: 'Alkaline Phosphatase', value: 95, unit: 'U/L', normalMin: 44, normalMax: 147, flag: 'normal' },
        { name: 'Total Protein', value: 7.2, unit: 'g/dL', normalMin: 6.0, normalMax: 8.3, flag: 'normal' },
        { name: 'Albumin', value: 3.8, unit: 'g/dL', normalMin: 3.5, normalMax: 5.5, flag: 'normal' },
        { name: 'Globulin', value: 3.4, unit: 'g/dL', normalMin: 2.0, normalMax: 3.5, flag: 'normal' },
    ],
    flags: [
        { status: 'high', test: 'Total Bilirubin', message: 'Elevated bilirubin — may indicate liver processing issues. Monitor for jaundice symptoms.', messageHi: 'बिलीरुबिन बढ़ा हुआ है — लिवर प्रोसेसिंग समस्या का संकेत। पीलिया के लक्षणों पर नज़र रखें।' },
        { status: 'high', test: 'Direct Bilirubin', message: 'Direct bilirubin elevated — liver is working harder than usual.', messageHi: 'डायरेक्ट बिलीरुबिन बढ़ा हुआ — लिवर सामान्य से अधिक काम कर रहा है।' },
        { status: 'high', test: 'SGOT (AST)', message: 'Mildly elevated AST — could indicate liver stress. Avoid alcohol and fatty foods.', messageHi: 'AST हल्का बढ़ा हुआ — लिवर स्ट्रेस का संकेत। शराब और तला हुआ भोजन से बचें।' },
        { status: 'high', test: 'SGPT (ALT)', message: 'Elevated ALT — more specific liver marker. Warrants follow-up testing.', messageHi: 'ALT बढ़ा हुआ — अधिक विशिष्ट लिवर मार्कर। फॉलो-अप टेस्ट की आवश्यकता।' },
    ],
    advice: '🩺 **Recommended Actions:**\n\n1. **Consult a gastroenterologist** about your elevated liver enzymes.\n2. **Avoid alcohol** completely until follow-up tests normalize.\n3. **Diet:** Reduce fried/fatty foods. Include turmeric, green vegetables, and citrus fruits.\n4. **Ultrasound abdomen** recommended to check for fatty liver.\n5. **Retest in 4 weeks** to monitor trend.',
    adviceHi: '🩺 **अनुशंसित कार्य:**\n\n1. **गैस्ट्रोएंटरोलॉजिस्ट से परामर्श करें** बढ़े हुए लिवर एंजाइम के बारे में।\n2. फॉलो-अप टेस्ट सामान्य होने तक **शराब से पूर्ण परहेज** करें।\n3. **आहार:** तला हुआ/वसायुक्त भोजन कम करें। हल्दी, हरी सब्जियां और खट्टे फल शामिल करें।\n4. फैटी लिवर की जांच के लिए **पेट का अल्ट्रासाउंड** अनुशंसित।\n5. **4 सप्ताह में पुनः जांच** प्रवृत्ति की निगरानी के लिए।',
    riskScore: 55,
};

export const SAMPLE_REPORTS = {
    cbc: { label: 'CBC (Blood Count)', report: SAMPLE_CBC_REPORT },
    lft: { label: 'LFT (Liver Function)', report: SAMPLE_LFT_REPORT },
};
