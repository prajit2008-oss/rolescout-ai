import type { LanguageCode } from "@/lib/schemas/agent";

export interface UiLabels {
  header: {
    subtitle: string;
    sandboxBadge: string;
    sandboxCompact: string;
    profileButton: string;
    healthReady: string;
    healthDegraded: string;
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
    minPromptError: string;
    maxPromptError: string;
  };
  executionTrace: {
    title: string;
    failoverBadge: string;
    retryButton: string;
    editPromptButton: string;
    safeFailureTitle: string;
  };
  resultsTable: {
    criticTitle: string;
    fitScoreLabel: string;
    confidenceHigh: string;
    confidenceMedium: string;
    confidenceLow: string;
    matchedSkillsLabel: string;
    missingSkillsLabel: string;
    noMatchedSkills: string;
    noMissingSkills: string;
    scoreBreakdownSkills: string;
    scoreBreakdownGithub: string;
    scoreBreakdownLocation: string;
    sourceLinkLabel: string;
    githubVerifiedLabel: string;
    githubUnverifiedLabel: string;
    copyBriefButton: string;
    copiedBriefButton: string;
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
    emptyDraftError: string;
    receiptTitle: string;
    openPreviewButton: string;
  };
  workspace: {
    loadingMessage: string;
    safeFailureBadge: string;
    safeFailureHeading: string;
    suggestionLabel: string;
    errorHeading: string;
    retryButton: string;
    discardedNotice: string;
    emptyBadge: string;
    emptyHeading: string;
    emptySubtitle: string;
    emptyFooter: string;
    capabilities: ReadonlyArray<{
      id: string;
      title: string;
      description: string;
    }>;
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
      healthReady: "Live AI + Search Ready",
      healthDegraded: "Provider Setup Needed",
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
      minPromptError: "Please describe the roles you want to find.",
      maxPromptError: "Please keep your request under 1000 characters.",
    },
    executionTrace: {
      title: "Execution Plan & Live Trace",
      failoverBadge: "Auto-Failover Used",
      retryButton: "Broaden Search & Retry",
      editPromptButton: "Edit Prompt & Try Again",
      safeFailureTitle: "Safe Failure Recovery",
    },
    resultsTable: {
      criticTitle: "Self-Check Critic Audit",
      fitScoreLabel: "Fit Score",
      confidenceHigh: "High Confidence",
      confidenceMedium: "Medium Confidence",
      confidenceLow: "Low Confidence",
      matchedSkillsLabel: "Matched Skills",
      missingSkillsLabel: "Skills to Build",
      noMatchedSkills: "No direct skill overlap detected",
      noMissingSkills: "No major skill gaps flagged",
      scoreBreakdownSkills: "Skills",
      scoreBreakdownGithub: "GitHub",
      scoreBreakdownLocation: "Location",
      sourceLinkLabel: "Verified Source",
      githubVerifiedLabel: "GitHub Stack",
      githubUnverifiedLabel: "GitHub org unverified",
      copyBriefButton: "Copy Brief",
      copiedBriefButton: "Copied",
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
      emptyDraftError:
        "Please ensure every selected draft has a non-empty subject and email body before approving.",
      receiptTitle: "Sandbox Outreach Emails Dispatched",
      openPreviewButton: "Open Live Email Preview",
    },
    workspace: {
      loadingMessage:
        "Scouting live roles, checking GitHub stacks, and auditing fit...",
      safeFailureBadge: "Safe Failure Recovery • Zero Hallucinations",
      safeFailureHeading: "Agent stopped safely without fabricating roles",
      suggestionLabel: "Suggestion:",
      errorHeading: "Unable to complete agent run",
      retryButton: "Retry Request",
      discardedNotice:
        "Outreach confirmation discarded — no sandbox emails were sent. Your verified role matches above remain available.",
      emptyBadge: "Execution Workspace",
      emptyHeading: "Ready to scout verified roles",
      emptySubtitle:
        "Enter your target role, location, and preferences on the left — or pick a quick preset — to trace live discovery, GitHub tech verification, deterministic fit scoring, and gated outreach drafts.",
      emptyFooter:
        "Zero unverified listings • Every outreach action requires approval",
      capabilities: [
        {
          id: "discovery-github",
          title: "Live Discovery & GitHub Stack Verification",
          description:
            "Queries active internship and job listings in real time and inspects public company GitHub repositories to verify real engineering languages.",
        },
        {
          id: "fit-critic",
          title: "Deterministic Fit Scoring & Self-Check Audit",
          description:
            "Computes transparent 0–100 skill match scores with matched and missing skills, then runs a self-check critic to flag weak or unverified leads.",
        },
        {
          id: "sandbox-outreach",
          title: "Human-Approved Sandbox Outreach & Exports",
          description:
            "Drafts tailored outreach in English, Tamil, or Hindi and gates every dispatch behind explicit human review in safe Sandbox Mode.",
        },
      ],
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
      healthReady: "AI + தேடல் தயார்",
      healthDegraded: "API அமைப்பு தேவை",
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
      minPromptError: "நீங்கள் தேடும் வேலை அல்லது பயிற்சி விவரத்தை உள்ளிடவும்.",
      maxPromptError: "தயவுசெய்து 1000 எழுத்துகளுக்குள் சுருக்கமாக உள்ளிடவும்.",
    },
    executionTrace: {
      title: "செயல் திட்டம் & நேரலை நிலை",
      failoverBadge: "தானியங்கி மாற்று மாதிரி",
      retryButton: "தேடலை விரிவாக்கி மீண்டும் முயற்சி",
      editPromptButton: "கோரிக்கையைத் திருத்தி முயற்சிக்கவும்",
      safeFailureTitle: "பாதுகாப்பான மீட்பு",
    },
    resultsTable: {
      criticTitle: "சுய-சரிபார்ப்பு தணிக்கை",
      fitScoreLabel: "பொருத்த மதிப்பெண்",
      confidenceHigh: "உயர் நம்பகத்தன்மை",
      confidenceMedium: "நடுத்தர நம்பகத்தன்மை",
      confidenceLow: "குறைந்த நம்பகத்தன்மை",
      matchedSkillsLabel: "பொருந்திய திறன்கள்",
      missingSkillsLabel: "வளர்க்க வேண்டிய திறன்கள்",
      noMatchedSkills: "நேரடி திறன் பொருத்தம் இல்லை",
      noMissingSkills: "முக்கிய திறன் குறைகள் இல்லை",
      scoreBreakdownSkills: "திறன்கள்",
      scoreBreakdownGithub: "GitHub",
      scoreBreakdownLocation: "இடம்",
      sourceLinkLabel: "சரிபார்க்கப்பட்ட மூலம்",
      githubVerifiedLabel: "GitHub தளம்",
      githubUnverifiedLabel: "GitHub அமைப்பு உறுதிப்படுத்தப்படவில்லை",
      copyBriefButton: "சுருக்கம் நகலெடு",
      copiedBriefButton: "நகலெடுக்கப்பட்டது",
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
      emptyDraftError:
        "தேர்ந்தெடுக்கப்பட்ட ஒவ்வொரு வரைவிலும் தலைப்பும் (Subject) உள்ளடக்கமும் காலியாக இல்லாமல் இருக்க வேண்டும்.",
      receiptTitle: "Sandbox மின்னஞ்சல்கள் அனுப்பப்பட்டன",
      openPreviewButton: "மின்னஞ்சல் முன்னோட்டத்தைத் திற",
    },
    workspace: {
      loadingMessage:
        "நேரலை வாய்ப்புகளைத் தேடி, GitHub stack மற்றும் பொருத்தத்தைச் சரிபார்க்கிறது...",
      safeFailureBadge: "பாதுகாப்பான நிறுத்தம் • கற்பனை முடிவுகள் இல்லை",
      safeFailureHeading: "முகவர் கற்பனை வாய்ப்புகளை உருவாக்காமல் பாதுகாப்பாக நின்றது",
      suggestionLabel: "பரிந்துரை:",
      errorHeading: "முகவர் இயக்கத்தை முடிக்க முடியவில்லை",
      retryButton: "மீண்டும் முயற்சி",
      discardedNotice:
        "மின்னஞ்சல் ஒப்புதல் ரத்து செய்யப்பட்டது — Sandbox மின்னஞ்சல்கள் அனுப்பப்படவில்லை.",
      emptyBadge: "செயல்பாட்டு பணியிடம்",
      emptyHeading: "சரிபார்க்கப்பட்ட வாய்ப்புகளைத் தேடத் தயார்",
      emptySubtitle:
        "இடதுபுறத்தில் உங்கள் இலக்கு பதவி, இடம் மற்றும் விவரங்களை உள்ளிடவும் அல்லது விரைவு மாதிரியைத் தேர்ந்தெடுக்கவும்.",
      emptyFooter: "சரிபார்க்கப்பட்ட தகவல்கள் மட்டுமே • மனித ஒப்புதல் கட்டாயம்",
      capabilities: [
        {
          id: "discovery-github",
          title: "நேரலை தேடல் & GitHub தொழில்நுட்ப சரிபார்ப்பு",
          description:
            "உண்மையான வேலை வாய்ப்புகளைத் தேடி, நிறுவனங்களின் பொது GitHub repositories மூலம் தொழில்நுட்பத் தளத்தைச் சரிபார்க்கிறது.",
        },
        {
          id: "fit-critic",
          title: "துல்லிய பொருத்த மதிப்பெண் & சுய-தணிக்கை",
          description:
            "0–100 திறன் பொருத்த மதிப்பெண்ணைக் கணக்கிட்டு, தவறான அல்லது ஆதாரமற்ற முடிவுகளைத் தடுக்கிறது.",
        },
        {
          id: "sandbox-outreach",
          title: "மனித ஒப்புதலுடன் Sandbox மின்னஞ்சல் & ஏற்றுமதி",
          description:
            "தமிழ், ஆங்கிலம் அல்லது இந்தியில் மின்னஞ்சல் வரைவுகளை உருவாக்கி, பாதுகாப்பான Sandbox முறையில் அனுப்புகிறது.",
        },
      ],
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
      healthReady: "लाइव AI + खोज तैयार",
      healthDegraded: "API सेटअप आवश्यक",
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
      minPromptError: "कृपया वह भूमिका या इंटर्नशिप लिखें जिसे आप खोजना चाहते हैं।",
      maxPromptError: "कृपया अपना अनुरोध 1000 अक्षरों से कम रखें।",
    },
    executionTrace: {
      title: "निष्पादन योजना और लाइव ट्रेस",
      failoverBadge: "ऑटो-फ़ेलओवर उपयोग हुआ",
      retryButton: "खोज व्यापक करें और पुनः प्रयास करें",
      editPromptButton: "प्रॉम्प्ट संपादित करें",
      safeFailureTitle: "सुरक्षित विफलता रिकवरी",
    },
    resultsTable: {
      criticTitle: "सेल्फ़-चेक क्रिटिक ऑडिट",
      fitScoreLabel: "फ़िट स्कोर",
      confidenceHigh: "उच्च विश्वास",
      confidenceMedium: "मध्यम विश्वास",
      confidenceLow: "कम विश्वास",
      matchedSkillsLabel: "मिलते-जुलते कौशल",
      missingSkillsLabel: "सुधार हेतु कौशल",
      noMatchedSkills: "सीधा कौशल मिलान नहीं मिला",
      noMissingSkills: "कोई बड़ा कौशल अंतर नहीं मिला",
      scoreBreakdownSkills: "कौशल",
      scoreBreakdownGithub: "GitHub",
      scoreBreakdownLocation: "स्थान",
      sourceLinkLabel: "सत्यापित स्रोत",
      githubVerifiedLabel: "GitHub स्टैक",
      githubUnverifiedLabel: "GitHub संगठन असत्यापित",
      copyBriefButton: "सारांश कॉपी",
      copiedBriefButton: "कॉपी हो गया",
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
      emptyDraftError:
        "स्वीकृति देने से पहले कृपया सुनिश्चित करें कि हर चयनित ड्राफ्ट में विषय और ईमेल सामग्री खाली न हो।",
      receiptTitle: "सैंडबॉक्स आउटरीच ईमेल भेजे गए",
      openPreviewButton: "लाइव ईमेल प्रीव्यू खोलें",
    },
    workspace: {
      loadingMessage:
        "लाइव भूमिकाएं खोज रहा है, GitHub स्टैक जांच रहा है और फ़िट स्कोर निकाल रहा है...",
      safeFailureBadge: "सुरक्षित रोक • कोई काल्पनिक परिणाम नहीं",
      safeFailureHeading: "एजेंट बिना काल्पनिक भूमिकाएं बनाए सुरक्षित रूप से रुक गया",
      suggestionLabel: "सुझाव:",
      errorHeading: "एजेंट रन पूरा नहीं हो सका",
      retryButton: "पुनः प्रयास करें",
      discardedNotice:
        "आउटरीच पुष्टि रद्द कर दी गई — कोई सैंडबॉक्स ईमेल नहीं भेजा गया। ऊपर सत्यापित भूमिकाएं उपलब्ध हैं।",
      emptyBadge: "निष्पादन कार्यक्षेत्र",
      emptyHeading: "सत्यापित भूमिकाएं खोजने के लिए तैयार",
      emptySubtitle:
        "बाईं ओर अपनी लक्षित भूमिका, स्थान और प्राथमिकताएं लिखें या त्वरित प्रीसेट चुनें।",
      emptyFooter:
        "केवल सत्यापित लिस्टिंग • हर ईमेल के लिए मानव स्वीकृति आवश्यक",
      capabilities: [
        {
          id: "discovery-github",
          title: "लाइव खोज और GitHub स्टैक सत्यापन",
          description:
            "सक्रिय इंटर्नशिप और जॉब लिस्टिंग खोजता है और कंपनियों के सार्वजनिक GitHub रिपॉजिटरी की भाषाओं को सत्यापित करता है।",
        },
        {
          id: "fit-critic",
          title: "निर्धारक फ़िट स्कोरिंग और सेल्फ़-चेक ऑडिट",
          description:
            "0–100 कौशल मिलान स्कोर निकालता है और असत्यापित या कमजोर परिणामों को फ़्लैग करता है।",
        },
        {
          id: "sandbox-outreach",
          title: "मानव-अनुमोदित सैंडबॉक्स आउटरीच और निर्यात",
          description:
            "अंग्रेजी, तमिल या हिंदी में ड्राफ्ट तैयार करता है और सैंडबॉक्स मोड में सुरक्षित अनुमोदन के बाद भेजता है।",
        },
      ],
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
