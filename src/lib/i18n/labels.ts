import type { LanguageCode } from "@/lib/schemas/agent";

export interface UiLabels {
  header: {
    subtitle: string;
    sandboxBadge: string;
    sandboxCompact: string;
    guideButton: string;
    profileButton: string;
    healthReady: string;
    healthDegraded: string;
  };
  nav: {
    discover: string;
    dashboard: string;
    tracker: string;
    assistant: string;
  };
  requestForm: {
    title: string;
    helper: string;
    inputLabel: string;
    placeholder: string;
    presetsLabel: string;
    presets: {
      pythonBengaluru: string;
      aerospaceMars: string;
    };
    workModeLabel: string;
    workModes: {
      any: string;
      remote: string;
      hybrid: string;
      onsite: string;
    };
    experienceLabel: string;
    experienceOptions: {
      any: string;
      internship: string;
      entryLevel: string;
    };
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
    engineReadyNote: string;
    retryButton: string;
    editPromptButton: string;
    safeFailureTitle: string;
    stepStatus: {
      pending: string;
      running: string;
      success: string;
      retried: string;
      failed: string;
      skipped: string;
    };
    toolNames: Record<string, string>;
    defaultSteps: ReadonlyArray<{
      stepNumber: number;
      title: string;
      reason: string;
    }>;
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
    reviewOutreachButton: string;
    copyBriefButton: string;
    copiedBriefButton: string;
    exportCsvButton: string;
    exportPdfButton: string;
    exportIcsButton: string;
    sortLabel: string;
    sortPriority: string;
    sortFit: string;
    sortRecent: string;
    priorityBadgePrefix: string;
    verifiedSourcePrefix: string;
    recentLabel: string;
    saveRoleButton: string;
    savedRoleButton: string;
    savedOnlyLabel: string;
    metricOpenings: string;
    metricRecent: string;
    metricTopPriority: string;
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
    receiptSubtitle: string;
    deliveredSandboxLabel: string;
    viewEmailButton: string;
    hideEmailButton: string;
    openExternalPreviewButton: string;
    openMailAppButton: string;
    fromLabel: string;
    toLabel: string;
    subjectLabel: string;
    bodyLabel: string;
    messageIdLabel: string;
    sandboxTag: string;
    wordsLabel: string;
    charsLabel: string;
    selectAllLabel: string;
    whatNextTitle: string;
    whatNextBody: string;
    copyFinalButton: string;
    markAppliedButton: string;
    markedAppliedBadge: string;
    openTrackerButton: string;
  };
  workspace: {
    tabRoles: string;
    tabOutreach: string;
    approvalNeededBadge: string;
    sentBadge: string;
    loadingMessage: string;
    clarificationTitle: string;
    clarificationSuggestionsLabel: string;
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
    extractNoMatch: string;
    extractAllPresent: string;
    extractAddedSingle: string;
    extractAddedPlural: string;
    pastRunsTitle: string;
    emptyRuns: string;
    rerunButton: string;
    clearHistoryButton: string;
    saveButton: string;
    savedBadge: string;
  };
  footer: {
    trustedSources: string;
    freshWindow: string;
    approvalRequired: string;
    guideLink: string;
    profileLink: string;
  };
  guideDrawer: {
    title: string;
    subtitle: string;
    howItWorksTitle: string;
    howItWorksSteps: ReadonlyArray<{
      title: string;
      description: string;
    }>;
    scoreTitle: string;
    scoreDescription: string;
    sandboxTitle: string;
    sandboxDescription: string;
    examplesTitle: string;
    tryExampleButton: string;
    examples: ReadonlyArray<{
      id: string;
      badge: string;
      title: string;
      prompt: string;
      language: LanguageCode;
    }>;
  };
}

const LABELS_BY_LANG: Record<LanguageCode, UiLabels> = {
  en: {
    header: {
      subtitle: "Autonomous Career Assistant",
      sandboxBadge: "Safe Preview Mode • No Real Emails Sent",
      sandboxCompact: "Safe Mode",
      guideButton: "Guide",
      profileButton: "Profile & Memory",
      healthReady: "AI & Search Ready",
      healthDegraded: "Setup Check Needed",
    },
    nav: {
      discover: "Discover & Outreach",
      dashboard: "Dashboard",
      tracker: "Application Tracker",
      assistant: "Career Assistant",
    },
    requestForm: {
      title: "Start a Search",
      helper:
        "Describe your target internship, preferred city, and outreach goal.",
      inputLabel: "Your Request",
      placeholder:
        "e.g., Find 4 full-stack TypeScript internships in Bengaluru, verify their tech stack, score my fit, and draft outreach emails.",
      presetsLabel: "Quick examples",
      presets: {
        pythonBengaluru: "Python Internships • Bengaluru",
        aerospaceMars: "Mars Safety Test",
      },
      workModeLabel: "Work Mode",
      workModes: {
        any: "Any Arrangement",
        remote: "Remote Only",
        hybrid: "Hybrid",
        onsite: "Onsite / In-Office",
      },
      experienceLabel: "Experience Level",
      experienceOptions: {
        any: "Any Level",
        internship: "Internship / Student",
        entryLevel: "Entry-Level / Fresher",
      },
      toneLabel: "Outreach Tone",
      tones: {
        concise: "Concise",
        warm: "Warm",
        direct: "Direct",
      },
      submitButton: "Find Roles & Draft Emails",
      runningButton: "Searching & Verifying...",
      minPromptError: "Please describe the roles you want to find.",
      maxPromptError: "Please keep your request under 1000 characters.",
    },
    executionTrace: {
      title: "Progress & Plan",
      engineReadyNote: "Verified live search & profile scoring active",
      retryButton: "Broaden Search & Retry",
      editPromptButton: "Edit Request & Try Again",
      safeFailureTitle: "Stopped Safely",
      stepStatus: {
        pending: "Pending",
        running: "In Progress",
        success: "Done",
        retried: "Adjusted",
        failed: "Stopped",
        skipped: "Skipped",
      },
      toolNames: {
        Planner: "Goal Analysis",
        "Tavily Search": "Live Search",
        "GitHub API": "Tech Check",
        "Fit Scorer": "Fit Match",
        "Self-Check Critic": "Quality Review",
      },
      defaultSteps: [
        {
          stepNumber: 1,
          title: "Understand Request & Profile",
          reason:
            "Identify target role, preferred city, language, and your saved skills.",
        },
        {
          stepNumber: 2,
          title: "Search Live Openings",
          reason:
            "Find active internship and engineering job postings matching your goal.",
        },
        {
          stepNumber: 3,
          title: "Check Company Tech Profiles",
          reason:
            "Verify employer engineering stacks from public repositories.",
        },
        {
          stepNumber: 4,
          title: "Calculate Fit Scores",
          reason:
            "Compare your skills, company tech stack, and location preferences.",
        },
        {
          stepNumber: 5,
          title: "Quality Review & Draft Emails",
          reason:
            "Verify every link and prepare outreach drafts for your approval.",
        },
      ],
    },
    resultsTable: {
      criticTitle: "Verified Quality Summary",
      fitScoreLabel: "Fit Score",
      confidenceHigh: "High Match",
      confidenceMedium: "Moderate Match",
      confidenceLow: "Low Match",
      matchedSkillsLabel: "Matched Skills",
      missingSkillsLabel: "Skills to Build",
      noMatchedSkills: "No direct skill overlap detected",
      noMissingSkills: "No major skill gaps flagged",
      scoreBreakdownSkills: "Skills",
      scoreBreakdownGithub: "Tech Stack",
      scoreBreakdownLocation: "Location",
      sourceLinkLabel: "View Job Posting",
      githubVerifiedLabel: "Verified Tech Stack",
      githubUnverifiedLabel: "Tech profile not listed",
      reviewOutreachButton: "Review & Send Drafts",
      copyBriefButton: "Copy Brief",
      copiedBriefButton: "Copied",
      exportCsvButton: "Export CSV",
      exportPdfButton: "Save PDF",
      exportIcsButton: "Calendar Reminder",
      sortLabel: "Sort:",
      sortPriority: "Priority Order",
      sortFit: "Highest Fit",
      sortRecent: "Most Recent",
      priorityBadgePrefix: "Priority",
      verifiedSourcePrefix: "Legit Source",
      recentLabel: "Recent (30d)",
      saveRoleButton: "Save",
      savedRoleButton: "Saved",
      savedOnlyLabel: "Saved only",
      metricOpenings: "Verified Openings",
      metricRecent: "Recent (30d)",
      metricTopPriority: "Top Priority Match",
    },
    confirmationPanel: {
      lockTitle: "Review & Approve Outreach Drafts",
      lockSubtitle:
        "No emails are sent until you click Approve below. Edit any subject or message — all sends route to safe preview inboxes with instant viewing.",
      copyButton: "Copy",
      copiedButton: "Copied",
      cancelButton: "Discard Drafts",
      approveButton: "Approve & Send to Sandbox",
      sendingButton: "Sending to Sandbox Inbox...",
      emptyDraftError:
        "Please make sure every selected draft has a subject and message before sending.",
      receiptTitle: "Outreach Emails Delivered to Sandbox Inbox",
      receiptSubtitle: "Safe preview delivery complete — no real external inboxes contacted",
      deliveredSandboxLabel: "Delivered to Sandbox Inbox",
      viewEmailButton: "View Sent Email",
      hideEmailButton: "Hide Email",
      openExternalPreviewButton: "Open External Preview",
      openMailAppButton: "Open in Mail App",
      fromLabel: "From",
      toLabel: "To",
      subjectLabel: "Subject",
      bodyLabel: "Email Body",
      messageIdLabel: "Receipt ID",
      sandboxTag: "Sandbox",
      wordsLabel: "words",
      charsLabel: "chars",
      selectAllLabel: "Select all",
      whatNextTitle: "What Happens Next?",
      whatNextBody:
        "This verified outreach passed the one-time approval lock and delivered to a safe .example.com sandbox inbox (no real company inbox was emailed). Copy any final message below to send via Gmail/LinkedIn yourself, or mark these companies as Applied in your Tracker with a 4-day follow-up reminder.",
      copyFinalButton: "Copy Final Email",
      markAppliedButton: "Mark Applied & Set 4-Day Follow-Up",
      markedAppliedBadge: "Logged in Tracker as Applied",
      openTrackerButton: "Open Application Tracker",
    },
    workspace: {
      tabRoles: "Matched Roles",
      tabOutreach: "Outreach & Send",
      approvalNeededBadge: "Approval Needed",
      sentBadge: "Sent",
      loadingMessage:
        "Searching active openings, verifying company tech stacks, and scoring your fit...",
      clarificationTitle: "Clarification Needed Before Searching",
      clarificationSuggestionsLabel: "Choose a suggested search to run immediately:",
      safeFailureBadge: "Safe Stop • Zero Fake Results",
      safeFailureHeading: "Stopped safely without inventing roles",
      suggestionLabel: "Next step:",
      errorHeading: "Could not complete this search",
      retryButton: "Try Again",
      discardedNotice:
        "Outreach drafts discarded — no emails were sent. Your matched roles remain available in the Matched Roles tab.",
      emptyBadge: "Career Workspace",
      emptyHeading: "Ready to scout verified internships",
      emptySubtitle:
        "Enter the role and city you are looking for on the left — or open the Guide — to discover live openings, check company tech stacks, score your fit, and preview outreach emails.",
      emptyFooter:
        "Verified listings only • Every email requires your approval",
      capabilities: [
        {
          id: "discovery-github",
          title: "Live Search & Company Tech Check",
          description:
            "Finds active internship postings in real time and checks each company's public repositories to confirm real engineering languages.",
        },
        {
          id: "fit-critic",
          title: "Transparent 0–100 Fit Score",
          description:
            "Scores skill overlap (60), company tech alignment (25), and location match (15) with clear skill gaps and verified links.",
        },
        {
          id: "sandbox-outreach",
          title: "Approval-Gated Outreach & Exports",
          description:
            "Writes tailored drafts in English, Tamil, or Hindi, locks sending behind your review, and exports CSV trackers and calendar reminders.",
        },
      ],
    },
    profileDrawer: {
      title: "Profile & Session Memory",
      subtitle:
        "Saved in your browser to personalize role scoring and email drafts.",
      nameLabel: "Full Name",
      roleLabel: "Current Role / Degree",
      skillsLabel: "Skills",
      locationsLabel: "Preferred Locations",
      bioExtractorTitle: "Quick Resume / Bio Skill Extractor",
      bioExtractorPlaceholder:
        "Paste your resume summary or project skills (e.g. Built FastAPI + React + PostgreSQL apps with Docker and Embedded C on ESP32)...",
      extractButton: "Extract Skills",
      extractNoMatch: "No engineering skills detected in text",
      extractAllPresent: "All detected skills already in profile",
      extractAddedSingle: "new skill added",
      extractAddedPlural: "new skills added",
      pastRunsTitle: "Past Searches",
      emptyRuns: "No previous searches recorded in this browser yet.",
      rerunButton: "Run Again",
      clearHistoryButton: "Clear History",
      saveButton: "Save Profile",
      savedBadge: "Saved",
    },
    footer: {
      trustedSources: "Trusted Career Portals & ATS Only",
      freshWindow: "Freshness Window: Last 30 Days",
      approvalRequired: "Human Approval Required Before Send",
      guideLink: "Guide",
      profileLink: "Profile & Memory",
    },
    guideDrawer: {
      title: "How to Use RoleScout AI",
      subtitle:
        "A quick walkthrough of the workflow, fit scoring, and safe email preview.",
      howItWorksTitle: "3-Step Workflow",
      howItWorksSteps: [
        {
          title: "1. Describe your internship goal",
          description:
            "Type your target role, preferred city, and tone in English, Tamil, or Hindi — or click a quick example.",
        },
        {
          title: "2. Review verified matches & fit scores",
          description:
            "Inspect live job links, confirmed company tech stacks, matched skills, and export a CSV tracker or calendar follow-up.",
        },
        {
          title: "3. Edit, approve & preview outreach",
          description:
            "Open the Outreach & Send tab, customize any draft, and approve delivery to inspect the sent email in Sandbox Mode.",
        },
      ],
      scoreTitle: "How Fit Score (0–100) Is Calculated",
      scoreDescription:
        "Scores are calculated deterministically without guessing: 60 points for skill overlap with the posting, 25 points for verified company tech stack match, and 15 points for location or remote fit.",
      sandboxTitle: "Safe Preview Mode Guarantee",
      sandboxDescription:
        "RoleScout AI never sends emails automatically and never contacts real external company inboxes during testing. Every approved email goes to a safe preview inbox you can inspect immediately.",
      examplesTitle: "Try a Scenario (1 Click)",
      tryExampleButton: "Load Example",
      examples: [
        {
          id: "ex-standard",
          badge: "End-to-End",
          title: "Python Backend Internships in Bengaluru",
          prompt:
            "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
          language: "en",
        },
        {
          id: "ex-tamil",
          badge: "Multilingual (தமிழ்)",
          title: "Frontend React Internships in Chennai",
          prompt:
            "சென்னையில் உள்ள Frontend React internship 4 தேடி, GitHub stack சரிபார்த்து, outreach email draft உருவாக்கு.",
          language: "ta",
        },
        {
          id: "ex-hindi",
          badge: "Multilingual (हिंदी)",
          title: "Java / Spring Boot Internships in Pune",
          prompt:
            "पुणे में Java या Spring Boot इंटर्नशिप ढूंढो और ईमेल ड्राफ्ट बनाओ",
          language: "hi",
        },
        {
          id: "ex-safefail",
          badge: "Safe Failure Test",
          title: "Impossible Location (Mars Colony 9)",
          prompt:
            "Find 3 aerospace propulsion internships on Mars Colony 9 and prepare outreach emails.",
          language: "en",
        },
      ],
    },
  },
  ta: {
    header: {
      subtitle: "தானியங்கி வேலை & பயிற்சி உதவியாளர்",
      sandboxBadge: "பாதுகாப்பு முன்னோட்ட முறை • உண்மை மின்னஞ்சல்கள் செல்லாது",
      sandboxCompact: "பாதுகாப்பு முறை",
      guideButton: "வழிகாட்டி",
      profileButton: "சுயவிவரம் & நினைவகம்",
      healthReady: "AI & தேடல் தயார்",
      healthDegraded: "அமைப்பு சரிபார்ப்பு தேவை",
    },
    nav: {
      discover: "தேடல் & மின்னஞ்சல்",
      dashboard: "முகப்புப் பலகை",
      tracker: "விண்ணப்ப கண்காணிப்பு",
      assistant: "தொழில் வழிகாட்டி AI",
    },
    requestForm: {
      title: "தேடலைத் தொடங்கு",
      helper:
        "நீங்கள் தேடும் பதவி, நகரம் மற்றும் மின்னஞ்சல் விவரங்களை உள்ளிடவும்.",
      inputLabel: "உங்கள் கோரிக்கை",
      placeholder:
        "எ.கா: சென்னையில் 4 Python backend internship தேடி, நிறுவன தொழில்நுட்பத்தை சரிபார்த்து, outreach email draft உருவாக்கு.",
      presetsLabel: "விரைவு உதாரணங்கள்",
      presets: {
        pythonBengaluru: "Python பயிற்சி • பெங்களூரு",
        aerospaceMars: "பாதுகாப்பு சோதனை (செவ்வாய்)",
      },
      workModeLabel: "பணி முறை",
      workModes: {
        any: "எந்த முறையும்",
        remote: "தொலைநிலை (Remote)",
        hybrid: "கலப்பு (Hybrid)",
        onsite: "நேரடி அலுவலகம்",
      },
      experienceLabel: "அனுபவ நிலை",
      experienceOptions: {
        any: "எந்த நிலையும்",
        internship: "பயிற்சி / மாணவர்",
        entryLevel: "தொடக்க நிலை / Fresher",
      },
      toneLabel: "மின்னஞ்சல் தொனி",
      tones: {
        concise: "சுருக்கம்",
        warm: "நட்பான",
        direct: "நேரடி",
      },
      submitButton: "வாய்ப்புகளைத் தேடு & வரைவு செய்",
      runningButton: "தேடி சரிபார்க்கிறது...",
      minPromptError: "நீங்கள் தேடும் வேலை அல்லது பயிற்சி விவரத்தை உள்ளிடவும்.",
      maxPromptError: "தயவுசெய்து 1000 எழுத்துகளுக்குள் சுருக்கமாக உள்ளிடவும்.",
    },
    executionTrace: {
      title: "செயல் திட்டம் & நிலை",
      engineReadyNote: "நேரலை தேடல் & பொருத்த மதிப்பீடு தயார்",
      retryButton: "தேடலை விரிவாக்கி மீண்டும் முயற்சி",
      editPromptButton: "கோரிக்கையைத் திருத்தி முயற்சிக்கவும்",
      safeFailureTitle: "பாதுகாப்பாக நிறுத்தப்பட்டது",
      stepStatus: {
        pending: "காத்திருக்கிறது",
        running: "செயல்பாட்டில்",
        success: "முடிந்தது",
        retried: "சரிசெய்யப்பட்டது",
        failed: "நிறுத்தப்பட்டது",
        skipped: "தவிர்க்கப்பட்டது",
      },
      toolNames: {
        Planner: "இலக்கு பகுப்பாய்வு",
        "Tavily Search": "நேரலை தேடல்",
        "GitHub API": "தொழில்நுட்ப சரிபார்ப்பு",
        "Fit Scorer": "பொருத்த மதிப்பீடு",
        "Self-Check Critic": "தர ஆய்வு",
      },
      defaultSteps: [
        {
          stepNumber: 1,
          title: "கோரிக்கை & சுயவிவர பகுப்பாய்வு",
          reason:
            "இலக்கு பதவி, விருப்ப நகரம், மொழி மற்றும் உங்கள் திறன்களைப் புரிந்துகொள்கிறது.",
        },
        {
          stepNumber: 2,
          title: "நேரலை வாய்ப்புகளைத் தேடு",
          reason:
            "உங்கள் இலக்குக்குப் பொருந்தும் செயலில் உள்ள பயிற்சி வாய்ப்புகளைத் தேடுகிறது.",
        },
        {
          stepNumber: 3,
          title: "நிறுவன தொழில்நுட்ப சரிபார்ப்பு",
          reason:
            "நிறுவனங்களின் பொது மென்பொருள் களஞ்சியங்களிலிருந்து தொழில்நுட்பத் தளத்தை உறுதிப்படுத்துகிறது.",
        },
        {
          stepNumber: 4,
          title: "பொருத்த மதிப்பெண் கணக்கீடு",
          reason:
            "உங்கள் திறன்கள், நிறுவன தொழில்நுட்பம் மற்றும் இடப் பொருத்தத்தை ஒப்பிடுகிறது.",
        },
        {
          stepNumber: 5,
          title: "தர ஆய்வு & மின்னஞ்சல் வரைவு",
          reason:
            "இணைப்புகளைச் சரிபார்த்து உங்கள் ஒப்புதலுக்காக மின்னஞ்சல் வரைவுகளைத் தயார் செய்கிறது.",
        },
      ],
    },
    resultsTable: {
      criticTitle: "சரிபார்க்கப்பட்ட தர அறிக்கை",
      fitScoreLabel: "பொருத்த மதிப்பெண்",
      confidenceHigh: "உயர் பொருத்தம்",
      confidenceMedium: "மிதமான பொருத்தம்",
      confidenceLow: "குறைந்த பொருத்தம்",
      matchedSkillsLabel: "பொருந்திய திறன்கள்",
      missingSkillsLabel: "வளர்க்க வேண்டிய திறன்கள்",
      noMatchedSkills: "நேரடி திறன் பொருத்தம் இல்லை",
      noMissingSkills: "முக்கிய திறன் குறைகள் இல்லை",
      scoreBreakdownSkills: "திறன்கள்",
      scoreBreakdownGithub: "தொழில்நுட்பம்",
      scoreBreakdownLocation: "இடம்",
      sourceLinkLabel: "வாய்ப்பைப் பார்",
      githubVerifiedLabel: "உறுதிப்படுத்தப்பட்ட தொழில்நுட்பம்",
      githubUnverifiedLabel: "தொழில்நுட்ப சுயவிவரம் இல்லை",
      reviewOutreachButton: "வரைவுகளைப் பார்த்து அனுப்பு",
      copyBriefButton: "சுருக்கம் நகலெடு",
      copiedBriefButton: "நகலெடுக்கப்பட்டது",
      exportCsvButton: "CSV பதிவிறக்கு",
      exportPdfButton: "PDF சேமி",
      exportIcsButton: "நினைவூட்டல் (.ics)",
      sortLabel: "வரிசை:",
      sortPriority: "முன்னுரிமை வரிசை",
      sortFit: "உயர் பொருத்தம்",
      sortRecent: "சமீபத்தியவை",
      priorityBadgePrefix: "முன்னுரிமை",
      verifiedSourcePrefix: "நம்பக தளம்",
      recentLabel: "சமீபத்திய (30 நாட்கள்)",
      saveRoleButton: "சேமி",
      savedRoleButton: "சேமிக்கப்பட்டது",
      savedOnlyLabel: "சேமித்தவை மட்டும்",
      metricOpenings: "சரிபார்க்கப்பட்டவை",
      metricRecent: "சமீபத்திய (30நா)",
      metricTopPriority: "சிறந்த பொருத்தம்",
    },
    confirmationPanel: {
      lockTitle: "மின்னஞ்சல் வரைவுகளைப் பார்த்து ஒப்புதல் அளிக்கவும்",
      lockSubtitle:
        "நீங்கள் கீழே ஒப்புதல் அளிக்கும் வரை எந்த மின்னஞ்சலும் அனுப்பப்படாது. தலைப்பு அல்லது உரையைத் திருத்தலாம் — அனைத்தும் பாதுகாப்பான முன்னோட்ட பெட்டிக்குச் செல்லும்.",
      copyButton: "நகலெடு",
      copiedButton: "நகலெடுக்கப்பட்டது",
      cancelButton: "வரைவுகளை நீக்கு",
      approveButton: "ஒப்புதல் அளித்து சோதனைப் பெட்டிக்கு அனுப்பு",
      sendingButton: "சோதனைப் பெட்டிக்கு அனுப்புகிறது...",
      emptyDraftError:
        "அனுப்பும் முன் தேர்ந்தெடுக்கப்பட்ட ஒவ்வொரு வரைவிலும் தலைப்பும் உரையும் இருப்பதை உறுதிசெய்க.",
      receiptTitle: "மின்னஞ்சல்கள் சோதனைப் பெட்டிக்கு அனுப்பப்பட்டன",
      receiptSubtitle: "பாதுகாப்பான முன்னோட்ட விநியோகம் முடிந்தது — வெளிப்புற முகவரிகளுக்கு அனுப்பப்படவில்லை",
      deliveredSandboxLabel: "சோதனைப் பெட்டியில் சேர்க்கப்பட்டது",
      viewEmailButton: "அனுப்பிய மின்னஞ்சலைப் பார்",
      hideEmailButton: "மின்னஞ்சலை மறை",
      openExternalPreviewButton: "வெளி முன்னோட்டத்தைத் திற",
      openMailAppButton: "Mail செயலியில் திற",
      fromLabel: "அனுப்புநர்",
      toLabel: "பெறுநர்",
      subjectLabel: "தலைப்பு",
      bodyLabel: "மின்னஞ்சல் உரை",
      messageIdLabel: "ரசீது எண்",
      sandboxTag: "சோதனை",
      wordsLabel: "சொற்கள்",
      charsLabel: "எழுத்துகள்",
      selectAllLabel: "அனைத்தையும் தேர்ந்தெடு",
      whatNextTitle: "அடுத்து என்ன நடக்கும்?",
      whatNextBody:
        "உங்கள் ஒப்புதலுக்குப் பிறகு இந்த மின்னஞ்சல் .example.com சோதனைப் பெட்டிக்கு பாதுகாப்பாக அனுப்பப்பட்டது (உண்மையான நிறுவன முகவரிக்கு அனுப்பப்படவில்லை). Gmail/LinkedIn வழியாக அனுப்ப 'மின்னஞ்சலை நகலெடு' அழுத்தவும், அல்லது 4-நாள் நினைவூட்டலுடன் 'விண்ணப்பித்ததாகக் குறி' என்பதைக் கிளிக் செய்யவும்.",
      copyFinalButton: "மின்னஞ்சலை நகலெடு",
      markAppliedButton: "விண்ணப்பித்ததாகக் குறி (4-நாள் நினைவூட்டல்)",
      markedAppliedBadge: "கண்காணிப்பில் சேர்க்கப்பட்டது",
      openTrackerButton: "விண்ணப்ப கண்காணிப்பைத் திற",
    },
    workspace: {
      tabRoles: "பொருந்திய வாய்ப்புகள்",
      tabOutreach: "மின்னஞ்சல் & அனுப்பு",
      approvalNeededBadge: "ஒப்புதல் தேவை",
      sentBadge: "அனுப்பப்பட்டது",
      loadingMessage:
        "நேரலை வாய்ப்புகளைத் தேடி, நிறுவன தொழில்நுட்பத்தையும் பொருத்தத்தையும் சரிபார்க்கிறது...",
      clarificationTitle: "தேடுவதற்கு முன் தெளிவு தேவை",
      clarificationSuggestionsLabel: "உடனே இயக்க கீழே உள்ள ஒன்றைத் தேர்ந்தெடுக்கவும்:",
      safeFailureBadge: "பாதுகாப்பான நிறுத்தம் • கற்பனை முடிவுகள் இல்லை",
      safeFailureHeading: "கற்பனை வாய்ப்புகளை உருவாக்காமல் பாதுகாப்பாக நின்றது",
      suggestionLabel: "அடுத்த படி:",
      errorHeading: "தேடலை முடிக்க முடியவில்லை",
      retryButton: "மீண்டும் முயற்சி",
      discardedNotice:
        "மின்னஞ்சல் வரைவுகள் நீக்கப்பட்டன — எந்த மின்னஞ்சலும் அனுப்பப்படவில்லை. பொருந்திய வாய்ப்புகள் மேலே உள்ளன.",
      emptyBadge: "தொழில் பணியிடம்",
      emptyHeading: "சரிபார்க்கப்பட்ட வாய்ப்புகளைத் தேடத் தயார்",
      emptySubtitle:
        "இடதுபுறத்தில் உங்கள் இலக்கு பதவி மற்றும் நகரத்தை உள்ளிடவும் — அல்லது வழிகாட்டியைத் திறக்கவும்.",
      emptyFooter: "சரிபார்க்கப்பட்ட வாய்ப்புகள் மட்டுமே • மனித ஒப்புதல் கட்டாயம்",
      capabilities: [
        {
          id: "discovery-github",
          title: "நேரலை தேடல் & நிறுவன தொழில்நுட்ப சரிபார்ப்பு",
          description:
            "உண்மையான பயிற்சி வாய்ப்புகளைத் தேடி, நிறுவனங்களின் பொது களஞ்சியங்கள் மூலம் தொழில்நுட்பத் தளத்தை உறுதிப்படுத்துகிறது.",
        },
        {
          id: "fit-critic",
          title: "தெளிவான 0–100 பொருத்த மதிப்பெண்",
          description:
            "திறன் பொருத்தம் (60), தொழில்நுட்பத் தளம் (25), இடப் பொருத்தம் (15) ஆகியவற்றைத் துல்லியமாகக் கணக்கிடுகிறது.",
        },
        {
          id: "sandbox-outreach",
          title: "ஒப்புதலுடன் மின்னஞ்சல் & ஏற்றுமதி",
          description:
            "தமிழ், ஆங்கிலம் அல்லது இந்தியில் வரைவுகளை உருவாக்கி, பாதுகாப்பான முன்னோட்ட பெட்டிக்கு அனுப்புகிறது.",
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
      bioExtractorTitle: "Resume / சுயவிவர திறன் பிரித்தெடுப்பான்",
      bioExtractorPlaceholder:
        "உங்கள் resume சுருக்கம் அல்லது திட்ட விவரங்களை ஒட்டவும் (எ.கா. FastAPI, React, PostgreSQL, Docker, Embedded C)...",
      extractButton: "திறன்களைப் பிரித்தெடு",
      extractNoMatch: "உரையில் தொழில்நுட்பத் திறன்கள் கண்டறியப்படவில்லை",
      extractAllPresent: "கண்டறியப்பட்ட திறன்கள் ஏற்கனவே உள்ளன",
      extractAddedSingle: "புதிய திறன் சேர்க்கப்பட்டது",
      extractAddedPlural: "புதிய திறன்கள் சேர்க்கப்பட்டன",
      pastRunsTitle: "முந்தைய தேடல்கள்",
      emptyRuns: "இந்த உலாவியில் முந்தைய தேடல்கள் எதுவும் இல்லை.",
      rerunButton: "மீண்டும் இயக்கு",
      clearHistoryButton: "வரலாற்றை அழி",
      saveButton: "சுயவிவரத்தைச் சேமி",
      savedBadge: "சேமிக்கப்பட்டது",
    },
    footer: {
      trustedSources: "நம்பகமான வேலை தளங்கள் மட்டுமே",
      freshWindow: "புதிய பதிவுகள்: கடந்த 30 நாட்கள்",
      approvalRequired: "அனுப்பும் முன் உங்கள் ஒப்புதல் கட்டாயம்",
      guideLink: "வழிகாட்டி",
      profileLink: "சுயவிவரம் & நினைவகம்",
    },
    guideDrawer: {
      title: "RoleScout AI வழிகாட்டி",
      subtitle:
        "செயல்முறை, பொருத்த மதிப்பெண் மற்றும் பாதுகாப்பான மின்னஞ்சல் முன்னோட்ட விளக்கம்.",
      howItWorksTitle: "3-படி செயல்முறை",
      howItWorksSteps: [
        {
          title: "1. உங்கள் பயிற்சி இலக்கை உள்ளிடவும்",
          description:
            "தமிழ், ஆங்கிலம் அல்லது இந்தியில் உங்கள் விருப்ப பதவி மற்றும் நகரத்தை உள்ளிடவும் அல்லது உதாரணத்தைத் தேர்ந்தெடுக்கவும்.",
        },
        {
          title: "2. சரிபார்க்கப்பட்ட வாய்ப்புகளைப் பார்க்கவும்",
          description:
            "வேலை இணைப்புகள், நிறுவன தொழில்நுட்பம், பொருந்திய திறன்களைப் பார்த்து CSV / நாட்காட்டி நினைவூட்டலைப் பதிவிறக்கவும்.",
        },
        {
          title: "3. திருத்தி, ஒப்புதல் அளித்து முன்னோட்டமிடுங்கள்",
          description:
            "மின்னஞ்சல் & அனுப்பு தாவலில் வரைவுகளைத் திருத்தி, பாதுகாப்பான சோதனைப் பெட்டியில் அனுப்பப்பட்ட மின்னஞ்சலைப் பார்க்கவும்.",
        },
      ],
      scoreTitle: "பொருத்த மதிப்பெண் (0–100) கணக்கீடு",
      scoreDescription:
        "மதிப்பெண்கள் துல்லியமாகக் கணக்கிடப்படுகின்றன: திறன் பொருத்தம் 60 புள்ளிகள், நிறுவன தொழில்நுட்ப ஒற்றுமை 25 புள்ளிகள், மற்றும் இடம் 15 புள்ளிகள்.",
      sandboxTitle: "பாதுகாப்பு முன்னோட்ட உத்தரவாதம்",
      sandboxDescription:
        "உங்கள் ஒப்புதல் இல்லாமல் எந்த மின்னஞ்சலும் அனுப்பப்படாது. சோதனை முறையில் உண்மையான நிறுவன முகவரிகளுக்கு மின்னஞ்சல் செல்லாது; உடனடியாக முன்னோட்டத்தில் பார்க்கலாம்.",
      examplesTitle: "உடனே சோதிக்கவும் (1 கிளிக்)",
      tryExampleButton: "உதாரணத்தை ஏற்று",
      examples: [
        {
          id: "ex-standard",
          badge: "முழு செயல்முறை",
          title: "பெங்களூரு Python Backend பயிற்சி",
          prompt:
            "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
          language: "en",
        },
        {
          id: "ex-tamil",
          badge: "தமிழ் மொழி",
          title: "சென்னை Frontend React பயிற்சி",
          prompt:
            "சென்னையில் உள்ள Frontend React internship 4 தேடி, GitHub stack சரிபார்த்து, outreach email draft உருவாக்கு.",
          language: "ta",
        },
        {
          id: "ex-hindi",
          badge: "हिंदी भाषा",
          title: "புனே Java / Spring Boot பயிற்சி",
          prompt:
            "पुणे में Java या Spring Boot इंटर्नशिप ढूंढो और ईमेल ड्राफ्ट बनाओ",
          language: "hi",
        },
        {
          id: "ex-safefail",
          badge: "பாதுகாப்பு சோதனை",
          title: "கற்பனை இடம் (Mars Colony 9)",
          prompt:
            "Find 3 aerospace propulsion internships on Mars Colony 9 and prepare outreach emails.",
          language: "en",
        },
      ],
    },
  },
  hi: {
    header: {
      subtitle: "स्वायत्त करियर सहायक",
      sandboxBadge: "सुरक्षित प्रीव्यू मोड • कोई वास्तविक ईमेल नहीं भेजा जाता",
      sandboxCompact: "सुरक्षित मोड",
      guideButton: "गाइड",
      profileButton: "प्रोफ़ाइल और मेमोरी",
      healthReady: "AI और खोज तैयार",
      healthDegraded: "सेटअप जांच आवश्यक",
    },
    nav: {
      discover: "खोज और ईमेल",
      dashboard: "डैशबोर्ड",
      tracker: "आवेदन ट्रैकर",
      assistant: "करियर सहायक AI",
    },
    requestForm: {
      title: "खोज शुरू करें",
      helper:
        "अपनी लक्षित इंटर्नशिप, पसंदीदा शहर और ईमेल लक्ष्य लिखें।",
      inputLabel: "आपका अनुरोध",
      placeholder:
        "उदाहरण: बेंगलुरु में 4 Python backend इंटर्नशिप खोजें, कंपनी का तकनीकी स्टैक जांचें, फिट स्कोर निकालें और ईमेल ड्राफ्ट बनाएं।",
      presetsLabel: "त्वरित उदाहरण",
      presets: {
        pythonBengaluru: "Python इंटर्नशिप • बेंगलुरु",
        aerospaceMars: "सुरक्षित विफलता परीक्षण",
      },
      workModeLabel: "कार्य मोड",
      workModes: {
        any: "कोई भी मोड",
        remote: "रिमोट (Work from Home)",
        hybrid: "हाइब्रिड",
        onsite: "ऑनसाइट / ऑफिस",
      },
      experienceLabel: "अनुभव स्तर",
      experienceOptions: {
        any: "कोई भी स्तर",
        internship: "इंटर्नशिप / छात्र",
        entryLevel: "एंट्री-लेवल / फ्रेशर",
      },
      toneLabel: "ईमेल टोन",
      tones: {
        concise: "संक्षिप्त",
        warm: "सहज",
        direct: "सीधा",
      },
      submitButton: "अवसर खोजें और ड्राफ्ट बनाएं",
      runningButton: "खोज और सत्यापन जारी...",
      minPromptError: "कृपया वह भूमिका या इंटर्नशिप लिखें जिसे आप खोजना चाहते हैं।",
      maxPromptError: "कृपया अपना अनुरोध 1000 अक्षरों से कम रखें।",
    },
    executionTrace: {
      title: "प्रगति और योजना",
      engineReadyNote: "लाइव खोज और फ़िट स्कोरिंग सक्रिय",
      retryButton: "खोज व्यापक करें और पुनः प्रयास करें",
      editPromptButton: "अनुरोध संपादित करें",
      safeFailureTitle: "सुरक्षित रूप से रोका गया",
      stepStatus: {
        pending: "प्रतीक्षारत",
        running: "प्रगति पर",
        success: "पूर्ण",
        retried: "समायोजित",
        failed: "रोका गया",
        skipped: "छोड़ा गया",
      },
      toolNames: {
        Planner: "लक्ष्य विश्लेषण",
        "Tavily Search": "लाइव खोज",
        "GitHub API": "तकनीकी जांच",
        "Fit Scorer": "फ़िट मिलान",
        "Self-Check Critic": "गुणवत्ता जांच",
      },
      defaultSteps: [
        {
          stepNumber: 1,
          title: "अनुरोध और प्रोफ़ाइल समझें",
          reason:
            "लक्षित भूमिका, शहर, भाषा और आपके सहेजे गए कौशल की पहचान करता है।",
        },
        {
          stepNumber: 2,
          title: "लाइव अवसर खोजें",
          reason:
            "आपके लक्ष्य से मेल खाने वाली सक्रिय इंटर्नशिप और इंजीनियरिंग नौकरियां खोजता है।",
        },
        {
          stepNumber: 3,
          title: "कंपनी तकनीकी प्रोफ़ाइल जांचें",
          reason:
            "सार्वजनिक कोड रिपॉजिटरी से कंपनी के वास्तविक टेक स्टैक की पुष्टि करता है।",
        },
        {
          stepNumber: 4,
          title: "फ़िट स्कोर की गणना करें",
          reason:
            "आपके कौशल, कंपनी के स्टैक और स्थान की प्राथमिकता की तुलना करता है।",
        },
        {
          stepNumber: 5,
          title: "गुणवत्ता जांच और ईमेल ड्राफ्ट",
          reason:
            "हर लिंक को सत्यापित करता है और आपकी स्वीकृति के लिए ईमेल ड्राफ्ट तैयार करता है।",
        },
      ],
    },
    resultsTable: {
      criticTitle: "सत्यापित गुणवत्ता सारांश",
      fitScoreLabel: "फ़िट स्कोर",
      confidenceHigh: "उच्च मिलान",
      confidenceMedium: "मध्यम मिलान",
      confidenceLow: "कम मिलान",
      matchedSkillsLabel: "मिलते-जुलते कौशल",
      missingSkillsLabel: "सुधार हेतु कौशल",
      noMatchedSkills: "सीधा कौशल मिलान नहीं मिला",
      noMissingSkills: "कोई बड़ा कौशल अंतर नहीं मिला",
      scoreBreakdownSkills: "कौशल",
      scoreBreakdownGithub: "टेक स्टैक",
      scoreBreakdownLocation: "स्थान",
      sourceLinkLabel: "जॉब पोस्टिंग देखें",
      githubVerifiedLabel: "सत्यापित टेक स्टैक",
      githubUnverifiedLabel: "टेक प्रोफ़ाइल उपलब्ध नहीं",
      reviewOutreachButton: "ड्राफ्ट देखें और भेजें",
      copyBriefButton: "सारांश कॉपी",
      copiedBriefButton: "कॉपी हो गया",
      exportCsvButton: "CSV निर्यात",
      exportPdfButton: "PDF सहेजें",
      exportIcsButton: "कैलेंडर रिमाइंडर",
      sortLabel: "क्रम:",
      sortPriority: "प्राथमिकता क्रम",
      sortFit: "उच्चतम फ़िट",
      sortRecent: "नवीनतम पोस्ट",
      priorityBadgePrefix: "प्राथमिकता",
      verifiedSourcePrefix: "विश्वसनीय स्रोत",
      recentLabel: "नवीनतम (30 दिन)",
      saveRoleButton: "सहेजें",
      savedRoleButton: "सहेजा गया",
      savedOnlyLabel: "केवल सहेजे गए",
      metricOpenings: "सत्यापित अवसर",
      metricRecent: "नवीनतम (30 दिन)",
      metricTopPriority: "शीर्ष प्राथमिकता स्कोर",
    },
    confirmationPanel: {
      lockTitle: "आउटरीच ड्राफ्ट की समीक्षा और स्वीकृति दें",
      lockSubtitle:
        "जब तक आप नीचे स्वीकृति नहीं देते, कोई ईमेल नहीं भेजा जाता। किसी भी विषय या संदेश को संपादित करें — सभी ईमेल तुरंत देखने योग्य सुरक्षित प्रीव्यू इनबॉक्स में जाते हैं।",
      copyButton: "कॉपी करें",
      copiedButton: "कॉपी हो गया",
      cancelButton: "ड्राफ्ट हटाएं",
      approveButton: "स्वीकृत करें और सैंडबॉक्स में भेजें",
      sendingButton: "सैंडबॉक्स इनबॉक्स में भेजा जा रहा है...",
      emptyDraftError:
        "कृपया सुनिश्चित करें कि हर चयनित ड्राफ्ट में विषय और संदेश दोनों भरे हों।",
      receiptTitle: "ईमेल सैंडबॉक्स इनबॉक्स में भेजे गए",
      receiptSubtitle: "सुरक्षित प्रीव्यू डिलीवरी पूर्ण — किसी वास्तविक बाहरी इनबॉक्स पर नहीं भेजा गया",
      deliveredSandboxLabel: "सैंडबॉक्स इनबॉक्स में डिलीवर",
      viewEmailButton: "भेजा गया ईमेल देखें",
      hideEmailButton: "ईमेल छिपाएं",
      openExternalPreviewButton: "बाहरी प्रीव्यू खोलें",
      openMailAppButton: "मेल ऐप में खोलें",
      fromLabel: "प्रेषक",
      toLabel: "प्राप्तकर्ता",
      subjectLabel: "विषय",
      bodyLabel: "ईमेल संदेश",
      messageIdLabel: "रसीद आईडी",
      sandboxTag: "सैंडबॉक्स",
      wordsLabel: "शब्द",
      charsLabel: "अक्षर",
      selectAllLabel: "सभी चुनें",
      whatNextTitle: "आगे क्या होगा?",
      whatNextBody:
        "आपकी स्वीकृति के बाद यह संदेश एक बार उपयोग होने वाले सुरक्षा लॉक से गुजरकर .example.com सैंडबॉक्स इनबॉक्स में भेजा गया (किसी वास्तविक कंपनी को ईमेल नहीं गया)। Gmail या LinkedIn से भेजने के लिए 'अंतिम ईमेल कॉपी करें' दबाएं, या 4-दिन के रिमाइंडर के साथ 'आवेदित चिह्नित करें' क्लिक करें।",
      copyFinalButton: "अंतिम ईमेल कॉपी करें",
      markAppliedButton: "आवेदित चिह्नित करें (4-दिन रिमाइंडर)",
      markedAppliedBadge: "ट्रैकर में आवेदित दर्ज",
      openTrackerButton: "आवेदन ट्रैकर खोलें",
    },
    workspace: {
      tabRoles: "मिलते अवसर",
      tabOutreach: "ईमेल और भेजें",
      approvalNeededBadge: "स्वीकृति आवश्यक",
      sentBadge: "भेजा गया",
      loadingMessage:
        "लाइव अवसर खोज रहा है, कंपनी के टेक स्टैक की जांच कर रहा है और फ़िट स्कोर निकाल रहा है...",
      clarificationTitle: "खोजने से पहले स्पष्टीकरण आवश्यक",
      clarificationSuggestionsLabel: "तुरंत चलाने के लिए कोई सुझाव चुनें:",
      safeFailureBadge: "सुरक्षित रोक • कोई काल्पनिक परिणाम नहीं",
      safeFailureHeading: "बिना काल्पनिक अवसर बनाए सुरक्षित रूप से रुक गया",
      suggestionLabel: "अगला कदम:",
      errorHeading: "यह खोज पूरी नहीं हो सकी",
      retryButton: "पुनः प्रयास करें",
      discardedNotice:
        "आउटरीच ड्राफ्ट हटा दिए गए — कोई ईमेल नहीं भेजा गया। आपके सत्यापित अवसर ऊपर उपलब्ध हैं।",
      emptyBadge: "करियर कार्यक्षेत्र",
      emptyHeading: "सत्यापित इंटर्नशिप खोजने के लिए तैयार",
      emptySubtitle:
        "बाईं ओर अपनी लक्षित भूमिका और शहर लिखें — या गाइड खोलें — लाइव अवसर देखने, टेक स्टैक जांचने और ईमेल प्रीव्यू करने के लिए।",
      emptyFooter:
        "केवल सत्यापित लिस्टिंग • हर ईमेल के लिए आपकी स्वीकृति आवश्यक",
      capabilities: [
        {
          id: "discovery-github",
          title: "लाइव खोज और कंपनी टेक जांच",
          description:
            "सक्रिय इंटर्नशिप पोस्टिंग खोजता है और कंपनी के सार्वजनिक कोड से वास्तविक टेक स्टैक की पुष्टि करता है।",
        },
        {
          id: "fit-critic",
          title: "पारदर्शी 0–100 फ़िट स्कोर",
          description:
            "कौशल मिलान (60), कंपनी टेक स्टैक (25) और स्थान (15) के आधार पर सटीक स्कोर दिखाता है।",
        },
        {
          id: "sandbox-outreach",
          title: "स्वीकृति-आधारित ईमेल और निर्यात",
          description:
            "अंग्रेजी, तमिल या हिंदी में ड्राफ्ट तैयार करता है और CSV व कैलेंडर रिमाइंडर निर्यात करता है।",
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
      bioExtractorTitle: "रिज़्यूमे / बायो कौशल एक्सट्रैक्टर",
      bioExtractorPlaceholder:
        "अपना रिज़्यूमे सारांश या प्रोजेक्ट कौशल पेस्ट करें (जैसे FastAPI, React, PostgreSQL, Docker, IoT)...",
      extractButton: "कौशल निकालें",
      extractNoMatch: "टेक्स्ट में कोई तकनीकी कौशल नहीं मिला",
      extractAllPresent: "पहचाने गए सभी कौशल पहले से मौजूद हैं",
      extractAddedSingle: "नया कौशल जोड़ा गया",
      extractAddedPlural: "नए कौशल जोड़े गए",
      pastRunsTitle: "पिछली खोजें",
      emptyRuns: "इस ब्राउज़र में अभी तक कोई पिछली खोज सहेजी नहीं गई है।",
      rerunButton: "फिर चलाएं",
      clearHistoryButton: "इतिहास साफ़ करें",
      saveButton: "प्रोफ़ाइल सहेजें",
      savedBadge: "सहेजा गया",
    },
    footer: {
      trustedSources: "केवल विश्वसनीय करियर पोर्टल और ATS",
      freshWindow: "नवीनतम पोस्ट: पिछले 30 दिन",
      approvalRequired: "भेजने से पहले मानव स्वीकृति आवश्यक",
      guideLink: "गाइड",
      profileLink: "प्रोफ़ाइल और मेमोरी",
    },
    guideDrawer: {
      title: "RoleScout AI उपयोग गाइड",
      subtitle:
        "वर्कफ़्लो, फ़िट स्कोरिंग और सुरक्षित ईमेल प्रीव्यू की त्वरित जानकारी।",
      howItWorksTitle: "3-चरण कार्यप्रणाली",
      howItWorksSteps: [
        {
          title: "1. अपना इंटर्नशिप लक्ष्य लिखें",
          description:
            "अंग्रेजी, तमिल या हिंदी में भूमिका, शहर और टोन लिखें या त्वरित उदाहरण चुनें।",
        },
        {
          title: "2. सत्यापित अवसर और स्कोर जांचें",
          description:
            "जॉब लिंक, कंपनी टेक स्टैक, कौशल मिलान देखें और CSV या कैलेंडर रिमाइंडर डाउनलोड करें।",
        },
        {
          title: "3. संपादित करें, स्वीकृत करें और प्रीव्यू देखें",
          description:
            "ईमेल और भेजें टैब खोलकर ड्राफ्ट संपादित करें और सैंडबॉक्स इनबॉक्स में भेजा गया ईमेल देखें।",
        },
      ],
      scoreTitle: "फ़िट स्कोर (0–100) कैसे बनता है",
      scoreDescription:
        "हर स्कोर स्पष्ट गणित पर आधारित है: कौशल मिलान के लिए 60 अंक, कंपनी के सत्यापित टेक स्टैक के लिए 25 अंक, और स्थान या रिमोट मिलान के लिए 15 अंक।",
      sandboxTitle: "सुरक्षित प्रीव्यू गारंटी",
      sandboxDescription:
        "आपकी स्वीकृति के बिना कोई ईमेल नहीं भेजा जाता। परीक्षण मोड में वास्तविक कंपनी ईमेल पतों पर कुछ नहीं जाता; आप तुरंत इनबॉक्स प्रीव्यू देख सकते हैं।",
      examplesTitle: "तुरंत आज़माएं (1 क्लिक)",
      tryExampleButton: "उदाहरण लोड करें",
      examples: [
        {
          id: "ex-standard",
          badge: "संपूर्ण प्रवाह",
          title: "बेंगलुरु में Python Backend इंटर्नशिप",
          prompt:
            "Find 4 Python backend internships in Bengaluru, verify their GitHub tech stack, score my fit, and draft outreach emails.",
          language: "en",
        },
        {
          id: "ex-tamil",
          badge: "तमिल (தமிழ்)",
          title: "चेन्नई में Frontend React इंटर्नशिप",
          prompt:
            "சென்னையில் உள்ள Frontend React internship 4 தேடி, GitHub stack சரிபார்த்து, outreach email draft உருவாக்கு.",
          language: "ta",
        },
        {
          id: "ex-hindi",
          badge: "हिंदी (Hindi)",
          title: "पुणे में Java / Spring Boot इंटर्नशिप",
          prompt:
            "पुणे में Java या Spring Boot इंटर्नशिप ढूंढो और ईमेल ड्राफ्ट बनाओ",
          language: "hi",
        },
        {
          id: "ex-safefail",
          badge: "सुरक्षित विफलता",
          title: "काल्पनिक स्थान (Mars Colony 9)",
          prompt:
            "Find 3 aerospace propulsion internships on Mars Colony 9 and prepare outreach emails.",
          language: "en",
        },
      ],
    },
  },
};

export function getUiLabels(lang: LanguageCode): UiLabels {
  return LABELS_BY_LANG[lang];
}
