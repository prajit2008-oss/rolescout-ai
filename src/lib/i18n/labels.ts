import type { LanguageCode } from "@/lib/schemas/agent";

export interface UiLabels {
  header: {
    subtitle: string;
    sandboxBadge: string;
    sandboxCompact: string;
    profileButton: string;
  };
  requestForm: {
    title: string;
    helper: string;
    placeholder: string;
    presetsLabel: string;
    toneLabel: string;
    tones: {
      concise: string;
      warm: string;
      direct: string;
    };
    submitButton: string;
    runningButton: string;
  };
  executionTrace: {
    title: string;
    failoverBadge: string;
    retryButton: string;
    safeFailureTitle: string;
  };
  resultsTable: {
    criticTitle: string;
    fitScoreLabel: string;
    matchedSkillsLabel: string;
    missingSkillsLabel: string;
    sourceLinkLabel: string;
    githubVerifiedLabel: string;
    githubUnverifiedLabel: string;
    exportCsvButton: string;
    exportIcsButton: string;
  };
  confirmationPanel: {
    lockTitle: string;
    lockSubtitle: string;
    copyButton: string;
    copiedButton: string;
    cancelButton: string;
    approveButton: string;
    sendingButton: string;
    receiptTitle: string;
    openPreviewButton: string;
  };
  profileDrawer: {
    title: string;
    subtitle: string;
    nameLabel: string;
    roleLabel: string;
    skillsLabel: string;
    locationsLabel: string;
    bioExtractorTitle: string;
    bioExtractorPlaceholder: string;
    extractButton: string;
    pastRunsTitle: string;
    emptyRuns: string;
    rerunButton: string;
    clearHistoryButton: string;
    saveButton: string;
    savedBadge: string;
  };
}

const LABELS_BY_LANG: Record<LanguageCode, UiLabels> = {
  en: {
    header: {
      subtitle: "Autonomous Career Agent",
      sandboxBadge: "Sandbox Mode • No Real Emails Sent",
      sandboxCompact: "Sandbox",
      profileButton: "Profile & Memory",
    },
    requestForm: {
      title: "Start a Task",
      helper:
        "Describe target roles, location, tech verification, and outreach goals.",
      placeholder:
        "e.g., Find 4 full-stack TypeScript internships in Bengaluru, verify their GitHub stack, score my fit, and draft outreach emails.",
      presetsLabel: "Quick presets",
      toneLabel: "Outreach Tone",
      tones: {
        concise: "Concise",
        warm: "Warm",
        direct: "Direct",
      },
      submitButton: "Run RoleScout Agent",
      runningButton: "Running RoleScout Agent...",
    },
    executionTrace: {
      title: "Execution Plan & Live Trace",
      failoverBadge: "Auto-Failover Used",
      retryButton: "Broaden Search & Retry",
      safeFailureTitle: "Safe Failure Recovery",
    },
    resultsTable: {
      criticTitle: "Self-Check Critic Audit",
      fitScoreLabel: "Fit Score",
      matchedSkillsLabel: "Matched Skills",
      missingSkillsLabel: "Skills to Build",
      sourceLinkLabel: "Verified Source",
      githubVerifiedLabel: "GitHub Stack",
      githubUnverifiedLabel: "GitHub org unverified",
      exportCsvButton: "Export CSV",
      exportIcsButton: "Follow-Up (.ics)",
    },
    confirmationPanel: {
      lockTitle: "Human Confirmation Required — Irreversible Action Gated",
      lockSubtitle:
        "No emails leave the system until you explicitly approve below. Review or edit any draft — all dispatches route strictly to non-delivering Ethereal Sandbox test addresses.",
      copyButton: "Copy",
      copiedButton: "Copied",
      cancelButton: "Cancel & Discard",
      approveButton: "Approve & Send to Sandbox",
      sendingButton: "Dispatching to Sandbox...",
      receiptTitle: "Sandbox Outreach Emails Dispatched",
      openPreviewButton: "Open Live Email Preview",
    },
    profileDrawer: {
      title: "Profile & Session Memory",
      subtitle:
        "Saved locally in your browser to personalize scoring and outreach drafts.",
      nameLabel: "Full Name",
      roleLabel: "Current Role / Degree",
      skillsLabel: "Skills",
      locationsLabel: "Preferred Locations",
      bioExtractorTitle: "Quick Bio / Resume Skill Extractor",
      bioExtractorPlaceholder:
        "Paste your resume summary, bio, or project stack (e.g. Built FastAPI + React + PostgreSQL apps with Docker and Embedded C on ESP32)...",
      extractButton: "Extract Skills",
      pastRunsTitle: "Past Runs History",
      emptyRuns: "No past agent runs recorded yet in this session.",
      rerunButton: "Re-run",
      clearHistoryButton: "Clear History",
      saveButton: "Save Preferences",
      savedBadge: "Saved",
    },
  },
  ta: {
    header: {
      subtitle: "தானியங்கி வேலை & பயிற்சி முகவர்",
      sandboxBadge: "Sandbox முறை • உண்மை மின்னஞ்சல்கள் அனுப்பப்படாது",
      sandboxCompact: "Sandbox",
      profileButton: "சுயவிவரம் & நினைவகம்",
    },
    requestForm: {
      title: "பணியைத் தொடங்கு",
      helper:
        "நீங்கள் தேடும் பதவி, இடம், GitHub சரிபார்ப்பு மற்றும் மின்னஞ்சல் விவரங்களை உள்ளிடவும்.",
      placeholder:
        "எ.கா: சென்னையில் 4 Python backend internship தேடி, GitHub stack சரிபார்த்து, outreach email draft உருவாக்கு.",
      presetsLabel: "விரைவு மாதிரிகள்",
      toneLabel: "மின்னஞ்சல் தொனி",
      tones: {
        concise: "சுருக்கம்",
        warm: "நட்பான",
        direct: "நேரடி",
      },
      submitButton: "RoleScout முகவரை இயக்கு",
      runningButton: "RoleScout முகவர் இயங்குகிறது...",
    },
    executionTrace: {
      title: "செயல் திட்டம் & நேரலை நிலை",
      failoverBadge: "தானியங்கி மாற்று மாதிரி",
      retryButton: "தேடலை விரிவாக்கி மீண்டும் முயற்சி",
      safeFailureTitle: "பாதுகாப்பான மீட்பு",
    },
    resultsTable: {
      criticTitle: "சுய-சரிபார்ப்பு தணிக்கை",
      fitScoreLabel: "பொருத்த மதிப்பெண்",
      matchedSkillsLabel: "பொருந்திய திறன்கள்",
      missingSkillsLabel: "வளர்க்க வேண்டிய திறன்கள்",
      sourceLinkLabel: "சரிபார்க்கப்பட்ட மூலம்",
      githubVerifiedLabel: "GitHub தளம்",
      githubUnverifiedLabel: "GitHub அமைப்பு உறுதிப்படுத்தப்படவில்லை",
      exportCsvButton: "CSV பதிவிறக்கு",
      exportIcsButton: "நினைவூட்டல் (.ics)",
    },
    confirmationPanel: {
      lockTitle: "மனித ஒப்புதல் தேவை — பாதுகாப்பு பூட்டு",
      lockSubtitle:
        "நீங்கள் கீழே ஒப்புதல் அளிக்கும் வரை எந்த மின்னஞ்சலும் அனுப்பப்படாது. வரைவுகளைத் திருத்தலாம் — அனைத்தும் Ethereal Sandbox சோதனை முகவரிக்கு மட்டுமே செல்லும்.",
      copyButton: "நகலெடு",
      copiedButton: "நகலெடுக்கப்பட்டது",
      cancelButton: "ரத்து செய்",
      approveButton: "ஒப்புதல் அளித்து Sandbox-க்கு அனுப்பு",
      sendingButton: "Sandbox-க்கு அனுப்புகிறது...",
      receiptTitle: "Sandbox மின்னஞ்சல்கள் அனுப்பப்பட்டன",
      openPreviewButton: "மின்னஞ்சல் முன்னோட்டத்தைத் திற",
    },
    profileDrawer: {
      title: "சுயவிவரம் & அமர்வு நினைவகம்",
      subtitle:
        "உங்கள் பொருத்த மதிப்பெண் மற்றும் மின்னஞ்சல்களைத் தனிப்பயனாக்க உலாவியில் சேமிக்கப்படும்.",
      nameLabel: "முழு பெயர்",
      roleLabel: "தற்போதைய நிலை / பட்டம்",
      skillsLabel: "திறன்கள்",
      locationsLabel: "விருப்ப இடங்கள்",
      bioExtractorTitle: "சுயவிவரம் / Resume திறன் பிரித்தெடுப்பான்",
      bioExtractorPlaceholder:
        "உங்கள் resume சுருக்கம் அல்லது திட்ட விவரங்களை ஒட்டவும் (எ.கா. FastAPI, React, PostgreSQL, Docker, Embedded C)...",
      extractButton: "திறன்களைப் பிரித்தெடு",
      pastRunsTitle: "முந்தைய தேடல் வரலாறு",
      emptyRuns: "இந்த அமர்வில் முந்தைய தேடல்கள் எதுவும் இல்லை.",
      rerunButton: "மீண்டும் இயக்கு",
      clearHistoryButton: "வரலாற்றை அழி",
      saveButton: "விருப்பங்களைச் சேமி",
      savedBadge: "சேமிக்கப்பட்டது",
    },
  },
  hi: {
    header: {
      subtitle: "स्वायत्त करियर एजेंट",
      sandboxBadge: "सैंडबॉक्स मोड • कोई वास्तविक ईमेल नहीं भेजा जाता",
      sandboxCompact: "सैंडबॉक्स",
      profileButton: "प्रोफ़ाइल और मेमोरी",
    },
    requestForm: {
      title: "कार्य शुरू करें",
      helper:
        "लक्षित भूमिका, स्थान, GitHub सत्यापन और आउटरीच ईमेल का विवरण लिखें।",
      placeholder:
        "उदाहरण: बेंगलुरु में 4 Python backend इंटर्नशिप खोजें, GitHub स्टैक जांचें, फिट स्कोर निकालें और ईमेल ड्राफ्ट बनाएं।",
      presetsLabel: "त्वरित प्रीसेट",
      toneLabel: "ईमेल टोन",
      tones: {
        concise: "संक्षिप्त",
        warm: "सहज",
        direct: "सीधा",
      },
      submitButton: "RoleScout एजेंट चलाएं",
      runningButton: "RoleScout एजेंट चल रहा है...",
    },
    executionTrace: {
      title: "निष्पादन योजना और लाइव ट्रेस",
      failoverBadge: "ऑटो-फ़ेलओवर उपयोग हुआ",
      retryButton: "खोज व्यापक करें और पुनः प्रयास करें",
      safeFailureTitle: "सुरक्षित विफलता रिकवरी",
    },
    resultsTable: {
      criticTitle: "सेल्फ़-चेक क्रिटिक ऑडिट",
      fitScoreLabel: "फ़िट स्कोर",
      matchedSkillsLabel: "मिलते-जुलते कौशल",
      missingSkillsLabel: "सुधार हेतु कौशल",
      sourceLinkLabel: "सत्यापित स्रोत",
      githubVerifiedLabel: "GitHub स्टैक",
      githubUnverifiedLabel: "GitHub संगठन असत्यापित",
      exportCsvButton: "CSV निर्यात",
      exportIcsButton: "रिमाइंडर (.ics)",
    },
    confirmationPanel: {
      lockTitle: "मानव पुष्टि आवश्यक — सुरक्षित गेट",
      lockSubtitle:
        "जब तक आप नीचे स्वीकृति नहीं देते, कोई भी ईमेल नहीं भेजा जाएगा। किसी भी ड्राफ्ट को संपादित करें — सभी ईमेल केवल Ethereal सैंडबॉक्स परीक्षण पतों पर जाते हैं।",
      copyButton: "कॉपी करें",
      copiedButton: "कॉपी हो गया",
      cancelButton: "रद्द करें",
      approveButton: "स्वीकृत करें और सैंडबॉक्स में भेजें",
      sendingButton: "सैंडबॉक्स में भेजा जा रहा है...",
      receiptTitle: "सैंडबॉक्स आउटरीच ईमेल भेजे गए",
      openPreviewButton: "लाइव ईमेल प्रीव्यू खोलें",
    },
    profileDrawer: {
      title: "प्रोफ़ाइल और सत्र मेमोरी",
      subtitle:
        "फ़िट स्कोरिंग और ईमेल ड्राफ्ट को वैयक्तिकृत करने के लिए ब्राउज़र में सहेजा गया।",
      nameLabel: "पूरा नाम",
      roleLabel: "वर्तमान भूमिका / डिग्री",
      skillsLabel: "कौशल",
      locationsLabel: "पसंदीदा स्थान",
      bioExtractorTitle: "बायो / रिज़्यूमे कौशल एक्सट्रैक्टर",
      bioExtractorPlaceholder:
        "अपना रिज़्यूमे सारांश या प्रोजेक्ट स्टैक पेस्ट करें (जैसे FastAPI, React, PostgreSQL, Docker, IoT)...",
      extractButton: "कौशल निकालें",
      pastRunsTitle: "पिछली खोज इतिहास",
      emptyRuns: "इस सत्र में अभी तक कोई पिछला रन सहेजा नहीं गया है।",
      rerunButton: "फिर चलाएं",
      clearHistoryButton: "इतिहास साफ़ करें",
      saveButton: "प्राथमिकताएं सहेजें",
      savedBadge: "सहेजा गया",
    },
  },
};

export function getUiLabels(lang: LanguageCode): UiLabels {
  return LABELS_BY_LANG[lang];
}
