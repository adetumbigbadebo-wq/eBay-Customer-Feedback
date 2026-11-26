import React, { useMemo, useRef, useState } from "react";

/**
 * ============================================================================
 * GOOGLE APPS SCRIPT ENDPOINT
 * Replace this URL with your deployed Google Apps Script Web App URL.
 * ============================================================================
 */
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwiRExzDg1D1nqhumhCmbkQE6qQk64R-0Pge6gOjf0w1j43Tz2ZCNghRqNnStYzPXi3gg/exec";

const MAX_TEXTAREA_LENGTH = 1000;

/**
 * ============================================================================
 * CONFIGURABLE OPTION LISTS (Q8 & Q10)
 * Edit these arrays to add, remove, or reorder options.
 * ============================================================================
 */
const Q8_OPTIONS: string[] = [
  "Amazon",
  "AliExpress",
  "Temu",
  "Shein",
  "Walmart",
  "Etsy",
  "Facebook Marketplace",
  "Jumia",
  "Konga",
  "Other",
  "None",
];

const Q10_OPTIONS: string[] = [
  "Item descriptions and accuracy",
  "Delivery speed and tracking",
  "Packaging quality",
  "Seller fees and pricing",
  "Returns and refunds",
  "Buyer protection and dispute resolution",
  "Search and product discovery",
  "Customer service",
  "Payment options",
  "Website and app ease of use",
  "Other",
];

const Q5_OPTIONS: string[] = ["Yes", "Partly", "No"];

type QuestionId =
  | "Q1"
  | "Q2"
  | "Q3"
  | "Q4"
  | "Q5"
  | "Q6"
  | "Q7"
  | "Q8"
  | "Q9"
  | "Q10"
  | "Q11"
  | "Q12";

type QuestionType =
  | "rating"
  | "textarea"
  | "radio"
  | "checkbox"
  | "select"
  | "email";

interface QuestionConfig {
  id: QuestionId;
  number: string;
  label: string;
  required: boolean;
  type: QuestionType;
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
  options?: string[];
  placeholder?: string;
}

/**
 * ============================================================================
 * SINGLE QUESTION CONFIGURATION ARRAY
 * Edit wording, requirement flags, or scale labels in one place.
 * ============================================================================
 */
const QUESTIONS: QuestionConfig[] = [
  {
    id: "Q1",
    number: "Q1",
    label: "Overall, how satisfied are you with your eBay shopping experience?",
    required: true,
    type: "rating",
    min: 1,
    max: 5,
    minLabel: "Very dissatisfied",
    maxLabel: "Very satisfied",
  },
  {
    id: "Q2",
    number: "Q2",
    label: "What is the primary reason for your satisfaction rating?",
    required: true,
    type: "textarea",
    placeholder: "Share what went well or what disappointed you...",
  },
  {
    id: "Q3",
    number: "Q3",
    label:
      "How likely are you to recommend shopping on eBay to a friend or colleague?",
    required: true,
    type: "rating",
    min: 0,
    max: 10,
    minLabel: "Not at all likely",
    maxLabel: "Extremely likely",
  },
  {
    id: "Q4",
    number: "Q4",
    label: "What is the main reason for your recommendation score?",
    required: true,
    type: "textarea",
    placeholder: "Tell us why you chose this score...",
  },
  {
    id: "Q5",
    number: "Q5",
    label:
      "Did the item condition and delivery match the seller's listing description?",
    required: true,
    type: "radio",
    options: Q5_OPTIONS,
  },
  {
    id: "Q6",
    number: "Q6",
    label:
      "What specific aspects of the item condition, packaging, or delivery could be improved?",
    required: false,
    type: "textarea",
    placeholder: "Optional — let us know any specific details...",
  },
  {
    id: "Q7",
    number: "Q7",
    label:
      "How do you rate eBay's pricing, seller fees, and overall value for money?",
    required: true,
    type: "rating",
    min: 1,
    max: 5,
    minLabel: "Very poor",
    maxLabel: "Very good",
  },
  {
    id: "Q8",
    number: "Q8",
    label:
      "Which other shopping platforms do you use regularly? (pick as many as apply)",
    required: false,
    type: "checkbox",
    options: Q8_OPTIONS,
  },
  {
    id: "Q9",
    number: "Q9",
    label: "What do other platforms do better than eBay?",
    required: false,
    type: "textarea",
    placeholder: "Optional — share what stands out elsewhere...",
  },
  {
    id: "Q10",
    number: "Q10",
    label: "What area should eBay prioritise improving most?",
    required: true,
    type: "select",
    options: Q10_OPTIONS,
    placeholder: "Select an area to prioritise...",
  },
  {
    id: "Q11",
    number: "Q11",
    label:
      "What is the single most important improvement eBay should make to enhance your experience?",
    required: true,
    type: "textarea",
    placeholder: "Describe the #1 change that would help you most...",
  },
  {
    id: "Q12",
    number: "Q12",
    label: "Email address (optional)",
    required: false,
    type: "email",
    placeholder: "you@example.com",
  },
];

const REQUIRED_QUESTION_IDS: QuestionId[] = QUESTIONS.filter(
  (q) => q.required
).map((q) => q.id);

interface FormState {
  Q1: number | null;
  Q2: string;
  Q3: number | null;
  Q4: string;
  Q5: string;
  Q6: string;
  Q7: number | null;
  Q8: string[];
  Q9: string;
  Q10: string;
  Q11: string;
  Q12: string;
  website: string; // Hidden honeypot field
}

const INITIAL_FORM_STATE: FormState = {
  Q1: null,
  Q2: "",
  Q3: null,
  Q4: "",
  Q5: "",
  Q6: "",
  Q7: null,
  Q8: [],
  Q9: "",
  Q10: "",
  Q11: "",
  Q12: "",
  website: "",
};

type FormErrors = Partial<Record<QuestionId, string>>;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * eBay wordmark logo matching eBay Customer Service header.
 * Replace this component's markup if you want to paste custom logo HTML.
 */
function EbayLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 48"
      className="h-8 w-auto shrink-0 sm:h-9"
      role="img"
      aria-label="eBay"
    >
      {/* e (#E53238) */}
      <path
        fill="#E53238"
        d="M27.5 26.5H6.8c.5 3.7 3.8 6.1 8.3 6.1 3.5 0 6-1.3 7.6-3.3l4 2.8c-2.6 2.9-6.6 4.5-11.8 4.5-8 0-13.4-4.8-13.4-11.6 0-6.9 5.5-11.6 13.2-11.6 8.1 0 12.9 4.8 12.9 11.8 0 .5 0 .9-.1 1.3zM7 22.8h15.2c-.5-3.6-3.4-5.6-7.5-5.6-4.2 0-7.1 2.1-7.7 5.6z"
      />
      {/* b (#0064D2) */}
      <path
        fill="#0064D2"
        d="M28 4h5.4v12.5c2-2.1 5-3.1 8.6-3.1 7.5 0 12.6 4.8 12.6 11.6 0 6.8-5.1 11.6-12.6 11.6-3.7 0-6.8-1.2-8.9-3.3V36H28V4zm13.3 13.5c-4.8 0-8 3.1-8 7.5s3.2 7.5 8 7.5c4.7 0 7.9-3.1 7.9-7.5s-3.2-7.5-7.9-7.5z"
      />
      {/* a (#F5AF02) */}
      <path
        fill="#F5AF02"
        d="M75.2 36v-2.6c-2.1 2.1-5.2 3.2-9.2 3.2-6.5 0-10.8-3.3-10.8-7.8s4.2-7 11.6-7H75V21c0-2.6-2.3-3.9-6.6-3.9-3.6 0-6.2 1.1-7.9 3l-3.9-2.9c2.6-2.6 6.7-3.8 12.1-3.8 7.5 0 11.7 3.1 11.7 8.8V36h-5.2zm-.2-10.6h-7.6c-4.8 0-6.9 1.2-6.9 3.4 0 2.4 2.4 3.9 6.3 3.9 4.9 0 8.2-2.4 8.2-6.1v-1.2z"
      />
      {/* y (#86B817) */}
      <path
        fill="#86B817"
        d="M81.2 14h5.7l8.5 16.6L103.8 14h5.7L93.4 45.5h-5.8l4.9-9.9L81.2 14z"
      />
    </svg>
  );
}

export default function App() {
  const [answers, setAnswers] = useState<FormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Refs to each question container for scrolling and focusing the first error
  const fieldContainerRefs = useRef<
    Partial<Record<QuestionId, HTMLDivElement | null>>
  >({});

  // Count how many of the 8 required questions currently have a valid answer
  const answeredRequiredCount = useMemo(() => {
    let count = 0;
    for (const id of REQUIRED_QUESTION_IDS) {
      const value = answers[id];
      if (typeof value === "number") {
        count += 1;
      } else if (typeof value === "string" && value.trim().length > 0) {
        count += 1;
      }
    }
    return count;
  }, [answers]);

  const progressPercentage = Math.round(
    (answeredRequiredCount / REQUIRED_QUESTION_IDS.length) * 100
  );

  const clearFieldError = (id: QuestionId) => {
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleRatingChange = (id: "Q1" | "Q3" | "Q7", value: number) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    clearFieldError(id);
  };

  const handleTextChange = (
    id: "Q2" | "Q4" | "Q6" | "Q9" | "Q11",
    value: string
  ) => {
    const clamped = value.slice(0, MAX_TEXTAREA_LENGTH);
    setAnswers((prev) => ({ ...prev, [id]: clamped }));
    if (clamped.trim().length > 0) {
      clearFieldError(id);
    }
  };

  const handleRadioChange = (id: "Q5", value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    clearFieldError(id);
  };

  const handleSelectChange = (id: "Q10", value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (value !== "") {
      clearFieldError(id);
    }
  };

  const handleEmailChange = (value: string) => {
    setAnswers((prev) => ({ ...prev, Q12: value }));
    if (value.trim() === "" || isValidEmail(value)) {
      clearFieldError("Q12");
    }
  };

  /**
   * Q8 mutual exclusivity rule:
   * - Selecting "None" clears all other platforms.
   * - Selecting any other platform clears "None".
   */
  const handleCheckboxToggle = (option: string) => {
    setAnswers((prev) => {
      const exists = prev.Q8.includes(option);
      let nextSelected: string[];

      if (option === "None") {
        nextSelected = exists ? [] : ["None"];
      } else {
        const withoutNone = prev.Q8.filter((item) => item !== "None");
        if (exists) {
          nextSelected = withoutNone.filter((item) => item !== option);
        } else {
          nextSelected = [...withoutNone, option];
        }
      }

      return { ...prev, Q8: nextSelected };
    });
  };

  const validateAll = (): FormErrors => {
    const nextErrors: FormErrors = {};

    for (const q of QUESTIONS) {
      if (q.required) {
        const val = answers[q.id];
        const isMissing =
          val === null ||
          (typeof val === "string" && val.trim().length === 0) ||
          (Array.isArray(val) && val.length === 0);

        if (isMissing) {
          nextErrors[q.id] = "This question is required";
        }
      }
    }

    if (answers.Q12.trim() !== "" && !isValidEmail(answers.Q12)) {
      nextErrors.Q12 = "Please enter a valid email address";
    }

    return nextErrors;
  };

  const scrollToAndFocusFirstError = (validationErrors: FormErrors) => {
    const firstErrorQuestion = QUESTIONS.find((q) => validationErrors[q.id]);
    if (!firstErrorQuestion) return;

    const container = fieldContainerRefs.current[firstErrorQuestion.id];
    if (!container) return;

    container.scrollIntoView({ behavior: "smooth", block: "center" });

    // Focus the first interactive control inside the errored question
    const focusTarget = container.querySelector<HTMLElement>(
      'input:checked, input, textarea, select'
    );
    if (focusTarget) {
      focusTarget.focus({ preventScroll: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    const validationErrors = validateAll();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      scrollToAndFocusFirstError(validationErrors);
      return;
    }

    // Honeypot check: if filled by a bot, silently skip submitting
    if (answers.website.trim() !== "") {
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      Q1: answers.Q1,
      Q2: answers.Q2.trim(),
      Q3: answers.Q3,
      Q4: answers.Q4.trim(),
      Q5: answers.Q5,
      Q6: answers.Q6.trim(),
      Q7: answers.Q7,
      Q8: answers.Q8,
      Q9: answers.Q9.trim(),
      Q10: answers.Q10,
      Q11: answers.Q11.trim(),
      Q12: answers.Q12.trim(),
      website: answers.website,
    };

    try {
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });

      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        "Something went wrong. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setAnswers(INITIAL_FORM_STATE);
    setErrors({});
    setSubmitError("");
    setIsSubmitting(false);
    setIsSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col">
      {/* Header matching eBay Customer Service */}
      <header className="w-full bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[752px] mx-auto px-4 py-3.5 sm:py-4 flex items-center gap-4 sm:gap-6">
          <EbayLogo />
          <span className="text-[20px] sm:text-[24px] font-normal tracking-tight text-[#191919] leading-tight">
            Customer Feedback
          </span>
        </div>
      </header>

      {/* Light-blue eBay banner */}
      <section
        aria-labelledby="banner-heading"
        className="w-full bg-[#D6E6FF]"
      >
        <div className="max-w-[752px] mx-auto px-4 py-6 sm:py-8">
          <h1
            id="banner-heading"
            className="text-[24px] sm:text-[28px] font-bold text-[#191919] leading-snug"
          >
            How was your eBay experience?
          </h1>
          <p className="mt-1.5 text-[15px] sm:text-[16px] text-[#191919] leading-relaxed">
            It takes about 2 minutes. Your feedback helps us improve.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[752px] mx-auto px-4 py-5 sm:py-8">
        {isSubmitted ? (
          /* Thank-you screen */
          <section
            aria-labelledby="thank-you-heading"
            className="w-full max-w-[720px] mx-auto bg-[#F7F7F7] rounded-2xl p-6 sm:p-10 text-center"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#D6E6FF] text-[#0968F6]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <h2
              id="thank-you-heading"
              className="text-[22px] sm:text-[26px] font-bold text-[#191919]"
            >
              Thank you for your feedback!
            </h2>
            <p className="mt-2.5 text-[16px] text-[#707070] max-w-md mx-auto leading-relaxed">
              Your response has been recorded and will help us improve eBay for
              everyone.
            </p>
            <div className="mt-7">
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto sm:min-w-[240px] min-h-[48px] px-7 py-3 rounded-[24px] bg-[#0968F6] hover:bg-[#0654BA] active:bg-[#054496] text-white font-bold text-[16px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0968F6]"
              >
                Submit another response
              </button>
            </div>
          </section>
        ) : (
          /* Feedback form card */
          <div className="w-full max-w-[720px] mx-auto bg-[#F7F7F7] rounded-2xl p-4 sm:p-8">
            {/* Thin progress indicator */}
            <div className="mb-6 pb-5 border-b border-[#E2E2E2]">
              <div className="flex items-center justify-between gap-2 text-[14px] text-[#707070] mb-2">
                <span>
                  <span className="text-[#D31E1E] font-bold" aria-hidden="true">
                    *
                  </span>{" "}
                  Required question
                </span>
                <span className="font-medium text-[#191919] tabular-nums">
                  {answeredRequiredCount} of {REQUIRED_QUESTION_IDS.length}{" "}
                  required answered
                </span>
              </div>
              <div
                className="w-full h-1.5 bg-[#E0E0E0] rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={answeredRequiredCount}
                aria-valuemin={0}
                aria-valuemax={REQUIRED_QUESTION_IDS.length}
                aria-label={`${answeredRequiredCount} of ${REQUIRED_QUESTION_IDS.length} required questions answered`}
              >
                <div
                  className="h-full bg-[#0968F6] transition-all duration-200 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-7">
              {/* Hidden honeypot field */}
              <div
                aria-hidden="true"
                className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0 pointer-events-none"
              >
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={answers.website}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      website: e.target.value,
                    }))
                  }
                />
              </div>

              {QUESTIONS.map((q) => {
                const errorMsg = errors[q.id];
                const errorId = `${q.id}-error`;

                if (q.type === "rating") {
                  const min = q.min ?? 1;
                  const max = q.max ?? 5;
                  const values = Array.from(
                    { length: max - min + 1 },
                    (_, i) => min + i
                  );
                  const selectedValue = answers[q.id] as number | null;
                  const isScale5 = values.length === 5;

                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        fieldContainerRefs.current[q.id] = el;
                      }}
                    >
                      <fieldset
                        aria-invalid={Boolean(errorMsg) || undefined}
                        aria-describedby={errorMsg ? errorId : undefined}
                        className="min-w-0"
                      >
                        <legend className="text-[16px] font-semibold text-[#191919] leading-snug mb-3">
                          <span className="mr-1.5">{q.number}.</span>
                          {q.label}
                          {q.required && (
                            <span
                              className="text-[#D31E1E] ml-1"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          )}
                          {q.required && (
                            <span className="sr-only"> (required)</span>
                          )}
                        </legend>

                        <div
                          className={
                            isScale5
                              ? "grid grid-cols-5 gap-2"
                              : "flex flex-wrap gap-2"
                          }
                        >
                          {values.map((val) => {
                            const isSelected = selectedValue === val;
                            let ariaAnchor = "";
                            if (val === min && q.minLabel) {
                              ariaAnchor = ` - ${q.minLabel}`;
                            } else if (val === max && q.maxLabel) {
                              ariaAnchor = ` - ${q.maxLabel}`;
                            }

                            return (
                              <label
                                key={val}
                                className={
                                  isScale5
                                    ? "relative block cursor-pointer"
                                    : "relative block cursor-pointer min-w-[44px] flex-1 basis-[44px] sm:flex-initial sm:w-[48px]"
                                }
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  value={val}
                                  checked={isSelected}
                                  onChange={() =>
                                    handleRatingChange(
                                      q.id as "Q1" | "Q3" | "Q7",
                                      val
                                    )
                                  }
                                  aria-label={`${val}${ariaAnchor}`}
                                  className="peer sr-only"
                                />
                                <span
                                  className={`flex items-center justify-center min-h-[46px] sm:min-h-[48px] w-full rounded-lg border text-[16px] font-semibold tabular-nums select-none transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0968F6] ${
                                    isSelected
                                      ? "bg-[#0968F6] border-[#0968F6] text-white"
                                      : errorMsg
                                      ? "bg-white border-[#D31E1E] text-[#191919] hover:border-[#0968F6]"
                                      : "bg-white border-[#C7C7C7] text-[#191919] hover:border-[#0968F6] hover:bg-[#F0F6FF]"
                                  }`}
                                >
                                  {val}
                                </span>
                              </label>
                            );
                          })}
                        </div>

                        {(q.minLabel || q.maxLabel) && (
                          <div className="mt-2 flex items-start justify-between gap-4 text-[13px] text-[#707070]">
                            <span>
                              {min} = {q.minLabel}
                            </span>
                            <span className="text-right">
                              {max} = {q.maxLabel}
                            </span>
                          </div>
                        )}
                      </fieldset>

                      {errorMsg && <InlineError id={errorId} message={errorMsg} />}
                    </div>
                  );
                }

                if (q.type === "textarea") {
                  const val = answers[q.id] as string;
                  const counterId = `${q.id}-counter`;
                  const describedBy = [
                    errorMsg ? errorId : null,
                    counterId,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        fieldContainerRefs.current[q.id] = el;
                      }}
                    >
                      <label
                        htmlFor={q.id}
                        className="block text-[16px] font-semibold text-[#191919] leading-snug mb-2.5"
                      >
                        <span className="mr-1.5">{q.number}.</span>
                        {q.label}
                        {q.required && (
                          <span
                            className="text-[#D31E1E] ml-1"
                            aria-hidden="true"
                          >
                            *
                          </span>
                        )}
                        {q.required && (
                          <span className="sr-only"> (required)</span>
                        )}
                      </label>

                      <textarea
                        id={q.id}
                        name={q.id}
                        rows={3}
                        maxLength={MAX_TEXTAREA_LENGTH}
                        required={q.required}
                        aria-required={q.required || undefined}
                        aria-invalid={Boolean(errorMsg) || undefined}
                        aria-describedby={describedBy}
                        placeholder={q.placeholder}
                        value={val}
                        onChange={(e) =>
                          handleTextChange(
                            q.id as "Q2" | "Q4" | "Q6" | "Q9" | "Q11",
                            e.target.value
                          )
                        }
                        className={`w-full rounded-lg bg-white px-3.5 py-3 text-[16px] leading-relaxed text-[#191919] placeholder:text-[#707070] border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0968F6] focus-visible:border-[#0968F6] ${
                          errorMsg
                            ? "border-[#D31E1E]"
                            : "border-[#C7C7C7] hover:border-[#8F8F8F]"
                        }`}
                      />

                      <div className="mt-1.5 flex items-start justify-between gap-3">
                        <div className="flex-1">
                          {errorMsg && (
                            <InlineError id={errorId} message={errorMsg} />
                          )}
                        </div>
                        <span
                          id={counterId}
                          className="text-[12px] text-[#707070] tabular-nums shrink-0 pt-0.5"
                        >
                          {val.length} / {MAX_TEXTAREA_LENGTH}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (q.type === "radio") {
                  const selectedValue = answers[q.id] as string;
                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        fieldContainerRefs.current[q.id] = el;
                      }}
                    >
                      <fieldset
                        aria-invalid={Boolean(errorMsg) || undefined}
                        aria-describedby={errorMsg ? errorId : undefined}
                        className="min-w-0"
                      >
                        <legend className="text-[16px] font-semibold text-[#191919] leading-snug mb-3">
                          <span className="mr-1.5">{q.number}.</span>
                          {q.label}
                          {q.required && (
                            <span
                              className="text-[#D31E1E] ml-1"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          )}
                          {q.required && (
                            <span className="sr-only"> (required)</span>
                          )}
                        </legend>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {(q.options ?? []).map((opt) => {
                            const isSelected = selectedValue === opt;
                            return (
                              <label
                                key={opt}
                                className={`relative flex items-center gap-3 min-h-[48px] px-4 py-2.5 rounded-lg border cursor-pointer transition-colors select-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0968F6] ${
                                  isSelected
                                    ? "bg-[#EEF5FF] border-[#0968F6] text-[#191919]"
                                    : errorMsg
                                    ? "bg-white border-[#D31E1E] text-[#191919] hover:border-[#0968F6]"
                                    : "bg-white border-[#C7C7C7] text-[#191919] hover:border-[#0968F6]"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  value={opt}
                                  checked={isSelected}
                                  onChange={() =>
                                    handleRadioChange("Q5", opt)
                                  }
                                  className="h-5 w-5 accent-[#0968F6] shrink-0 cursor-pointer"
                                />
                                <span className="text-[16px] font-medium">
                                  {opt}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {errorMsg && <InlineError id={errorId} message={errorMsg} />}
                    </div>
                  );
                }

                if (q.type === "checkbox") {
                  const selectedList = answers.Q8;
                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        fieldContainerRefs.current[q.id] = el;
                      }}
                    >
                      <fieldset className="min-w-0">
                        <legend className="text-[16px] font-semibold text-[#191919] leading-snug mb-3">
                          <span className="mr-1.5">{q.number}.</span>
                          {q.label}
                        </legend>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {(q.options ?? []).map((opt) => {
                            const isChecked = selectedList.includes(opt);
                            return (
                              <label
                                key={opt}
                                className={`flex items-center gap-3 min-h-[46px] px-3.5 py-2.5 rounded-lg border cursor-pointer transition-colors select-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0968F6] ${
                                  isChecked
                                    ? "bg-[#EEF5FF] border-[#0968F6] text-[#191919]"
                                    : "bg-white border-[#C7C7C7] text-[#191919] hover:border-[#0968F6]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  name={q.id}
                                  value={opt}
                                  checked={isChecked}
                                  onChange={() => handleCheckboxToggle(opt)}
                                  className="h-5 w-5 rounded accent-[#0968F6] shrink-0 cursor-pointer"
                                />
                                <span className="text-[16px]">{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  );
                }

                if (q.type === "select") {
                  const val = answers.Q10;
                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        fieldContainerRefs.current[q.id] = el;
                      }}
                    >
                      <label
                        htmlFor={q.id}
                        className="block text-[16px] font-semibold text-[#191919] leading-snug mb-2.5"
                      >
                        <span className="mr-1.5">{q.number}.</span>
                        {q.label}
                        {q.required && (
                          <span
                            className="text-[#D31E1E] ml-1"
                            aria-hidden="true"
                          >
                            *
                          </span>
                        )}
                        {q.required && (
                          <span className="sr-only"> (required)</span>
                        )}
                      </label>

                      <div className="relative">
                        <select
                          id={q.id}
                          name={q.id}
                          required={q.required}
                          aria-required={q.required || undefined}
                          aria-invalid={Boolean(errorMsg) || undefined}
                          aria-describedby={errorMsg ? errorId : undefined}
                          value={val}
                          onChange={(e) =>
                            handleSelectChange("Q10", e.target.value)
                          }
                          className={`w-full min-h-[48px] appearance-none rounded-lg bg-white pl-3.5 pr-10 py-3 text-[16px] border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0968F6] focus-visible:border-[#0968F6] ${
                            val === "" ? "text-[#707070]" : "text-[#191919]"
                          } ${
                            errorMsg
                              ? "border-[#D31E1E]"
                              : "border-[#C7C7C7] hover:border-[#8F8F8F]"
                          }`}
                        >
                          <option value="" disabled>
                            {q.placeholder}
                          </option>
                          {(q.options ?? []).map((opt) => (
                            <option
                              key={opt}
                              value={opt}
                              className="text-[#191919]"
                            >
                              {opt}
                            </option>
                          ))}
                        </select>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[#707070]"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>

                      {errorMsg && <InlineError id={errorId} message={errorMsg} />}
                    </div>
                  );
                }

                // Email input (Q12)
                return (
                  <div
                    key={q.id}
                    ref={(el) => {
                      fieldContainerRefs.current[q.id] = el;
                    }}
                  >
                    <label
                      htmlFor={q.id}
                      className="block text-[16px] font-semibold text-[#191919] leading-snug mb-2.5"
                    >
                      <span className="mr-1.5">{q.number}.</span>
                      {q.label}
                    </label>

                    <input
                      id={q.id}
                      name={q.id}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      aria-invalid={Boolean(errorMsg) || undefined}
                      aria-describedby={errorMsg ? errorId : undefined}
                      placeholder={q.placeholder}
                      value={answers.Q12}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      className={`w-full min-h-[48px] rounded-lg bg-white px-3.5 py-3 text-[16px] text-[#191919] placeholder:text-[#707070] border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0968F6] focus-visible:border-[#0968F6] ${
                        errorMsg
                          ? "border-[#D31E1E]"
                          : "border-[#C7C7C7] hover:border-[#8F8F8F]"
                      }`}
                    />

                    {errorMsg && <InlineError id={errorId} message={errorMsg} />}
                  </div>
                );
              })}

              {/* Network / submission error banner */}
              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#D31E1E] bg-[#FDF2F2] px-4 py-3 text-[15px] font-medium text-[#D31E1E] flex items-start gap-2.5"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-5 w-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>{submitError}</span>
                </div>
              )}

              {/* Submit button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto sm:min-w-[220px] min-h-[48px] px-8 py-3 rounded-[24px] bg-[#0968F6] hover:bg-[#0654BA] active:bg-[#054496] disabled:bg-[#0968F6]/70 disabled:cursor-not-allowed text-white font-bold text-[16px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0968F6]"
                >
                  {isSubmitting ? (
                    <>
                      <svg
                        className="h-5 w-5 animate-spin text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span>Sending...</span>
                    </>
                  ) : (
                    "Submit feedback"
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

function InlineError({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 text-[14px] font-medium text-[#D31E1E] flex items-center gap-1.5"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
      <span>{message}</span>
    </p>
  );
}
