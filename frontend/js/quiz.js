// ==========================================================
// TrustGuard AI - Scam Awareness Quiz
// ==========================================================

const QUESTIONS = [
  {
    channel: "SMS",
    text: "Dear customer, your bank KYC has expired. Your account will be blocked today. Update now: http://kyc-update-bank.xyz/login",
    answer: "scam",
    explanation: "This is a classic KYC phishing message. It uses fear and a deadline to push you onto a fake website.",
    flags: [
      "Threat of blocking your account \"today\" creates panic",
      "Link goes to an unofficial domain ending in .xyz",
      "Generic greeting (\"Dear customer\") instead of your name",
      "Banks do not complete KYC through links in text messages"
    ]
  },
  {
    channel: "SMS",
    text: "Rs 2,500.00 debited from A/c XX1234 on 08-Dec at ATM. If this was not you, call the number on the back of your card. Never share your OTP or PIN.",
    answer: "genuine",
    explanation: "This looks like a normal transaction alert. It only informs you, asks for nothing, has no link, and tells you to use the number already printed on your card. Even so, if you don't recognise the transaction, check using your bank's official app.",
    flags: [
      "No link to click",
      "No request for personal details or OTP",
      "Directs you to a number you already trust"
    ]
  },
  {
    channel: "WhatsApp",
    text: "Earn Rs 5,000 daily from home! Just like YouTube videos. Pay a Rs 500 registration fee to begin. Only 5 slots left, message now!",
    answer: "scam",
    explanation: "This is a fake work-from-home job. Real employers do not charge you to start working, and the earnings promised are unrealistic.",
    flags: [
      "Unrealistically high pay for very easy work",
      "Upfront \"registration fee\"",
      "Artificial scarcity (\"only 5 slots left\")",
      "Unsolicited message from an unknown number"
    ]
  },
  {
    channel: "SMS",
    text: "123456 is your OTP to log in to the College Portal. Valid for 10 minutes. Do not share this code with anyone.",
    answer: "genuine",
    explanation: "This looks like a genuine OTP message, but only if you just tried to log in. If you didn't, someone may be trying to access your account. In that case do not share the code and change your password.",
    flags: [
      "No link and no request to reply",
      "Clearly warns you not to share the code",
      "Safe only if YOU started the login"
    ]
  },
  {
    channel: "SMS",
    text: "Your parcel is held at the depot. Pay a Rs 49 redelivery fee to receive it: http://parcel-redeliver-fee.top",
    answer: "scam",
    explanation: "Fake delivery-fee messages are designed to steal card or UPI details. The small amount makes people careless.",
    flags: [
      "No courier name or tracking number",
      "Link uses an unrelated domain ending in .top",
      "Small fee is bait to capture your payment details"
    ]
  },
  {
    channel: "Email",
    text: "Reminder: Internal Assessment 2 begins Monday, 15 Dec. The timetable is available on the college portal under Exams. - Examination Cell",
    answer: "genuine",
    explanation: "This looks like a routine notice. It asks for no money or personal details, creates no panic, and points you to a portal you already use rather than a link. If you are unsure, open the portal yourself to confirm.",
    flags: [
      "No link, payment or password request",
      "Calm tone with no pressure",
      "Refers you to a portal you already know"
    ]
  },
  {
    channel: "Email",
    text: "CONGRATULATIONS! You have won Rs 25,00,000 in the Lucky Customer Draw. To claim your prize, send your Aadhaar number and bank details today.",
    answer: "scam",
    explanation: "You cannot win a lottery you never entered. This message is designed to collect your identity and bank details.",
    flags: [
      "Prize for a contest you never entered",
      "Asks for Aadhaar and bank details",
      "Pressure to respond \"today\""
    ]
  },
  {
    channel: "WhatsApp",
    text: "Sir, I wrongly paid you Rs 5,000. Please accept the payment request I just sent to refund me urgently.",
    answer: "scam",
    explanation: "This is a UPI collect-request scam. Approving the \"request\" and entering your PIN sends money out of your account. You never need a PIN to receive money.",
    flags: [
      "Asks you to \"accept\" a request to return money",
      "Urgency and emotional pressure",
      "Receiving money never requires your UPI PIN"
    ]
  },
  {
    channel: "SMS",
    text: "Your order #48213 has shipped and will arrive by Thursday. Track it in the app under My Orders.",
    answer: "genuine",
    explanation: "This looks like a normal shipping update. It contains no suspicious link and sends you to the official app. If you did not place an order, ignore it and check your account directly.",
    flags: [
      "No link or payment request",
      "Directs you to the official app",
      "Only reliable if you actually placed an order"
    ]
  },
  {
    channel: "Email",
    text: "Hi, I'm stuck in a meeting and can't talk. I need you to buy 5 gift cards for a client right away. Keep this confidential, I'll reimburse you. - Principal",
    answer: "scam",
    explanation: "This is an impersonation scam, often called a boss or authority scam. Scammers pretend to be someone you trust and ask for gift cards because they are hard to trace.",
    flags: [
      "Request for gift cards, which are a favourite of scammers",
      "\"Can't talk\" prevents you from verifying",
      "Secrecy and urgency",
      "Verify by calling the person on a known number"
    ]
  }
];

// ---------- State ----------
let questions = [];
let current = 0;
let score = 0;
let answered = false;
let chartInstance = null;

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function show(screenId) {
  ["startScreen", "quizScreen", "resultScreen"].forEach((id) => {
    $(id).classList.toggle("hidden", id !== screenId);
  });
}

// ---------- Quiz flow ----------
function startQuiz() {
  questions = shuffle(QUESTIONS);
  current = 0;
  score = 0;
  show("quizScreen");
  showQuestion();
}

function showQuestion() {
  answered = false;
  const q = questions[current];

  $("qCount").textContent = `Question ${current + 1} of ${questions.length}`;
  $("qScore").textContent = `Score: ${score}`;
  $("qBar").style.width = `${(current / questions.length) * 100}%`;
  $("qChannel").textContent = `Message via ${q.channel}`;
  $("qText").textContent = q.text;

  $("btnScam").disabled = false;
  $("btnGenuine").disabled = false;
  $("feedback").classList.add("hidden");
}

function submitAnswer(choice) {
  if (answered) return;
  answered = true;

  const q = questions[current];
  const correct = choice === q.answer;
  if (correct) score++;

  $("qScore").textContent = `Score: ${score}`;
  $("btnScam").disabled = true;
  $("btnGenuine").disabled = true;

  const feedback = $("feedback");
  feedback.className = "feedback " + (correct ? "correct" : "wrong");

  const label = q.answer === "scam" ? "a scam" : "genuine-looking";
  $("fbTitle").textContent = correct ? "Correct!" : `Not quite. This one is ${label}.`;
  $("fbExplain").textContent = q.explanation;

  const list = $("fbFlags");
  list.innerHTML = "";
  q.flags.forEach((flag) => {
    const li = document.createElement("li");
    li.textContent = flag;
    list.appendChild(li);
  });

  $("nextBtn").textContent = current === questions.length - 1 ? "See My Score" : "Next";
}

function nextQuestion() {
  if (current < questions.length - 1) {
    current++;
    showQuestion();
  } else {
    showResult();
  }
}

function showResult() {
  show("resultScreen");
  const total = questions.length;

  $("finalScore").textContent = `${score} / ${total}`;

  let message;
  if (score >= 9) message = "Excellent! You have sharp scam-spotting instincts. Keep staying alert.";
  else if (score >= 6) message = "Good work! You caught most of them. Review the explanations to sharpen your skills.";
  else message = "Keep practising. Scams are designed to fool people, and each one you study makes you safer.";
  $("finalMsg").textContent = message;

  drawChart(score, total - score);
}

function drawChart(correct, wrong) {
  // Chart.js comes from the internet; skip the chart if it failed to load.
  if (typeof Chart === "undefined") return;
  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart($("scoreChart"), {
    type: "doughnut",
    data: {
      labels: ["Correct", "Incorrect"],
      datasets: [{
        data: [correct, wrong],
        backgroundColor: ["#2E9E5B", "#D62839"],
        borderWidth: 0
      }]
    },
    options: {
      cutout: "65%",
      plugins: { legend: { position: "bottom" } }
    }
  });
}

// ---------- Events ----------
document.addEventListener("DOMContentLoaded", () => {
  $("startBtn").addEventListener("click", startQuiz);
  $("btnScam").addEventListener("click", () => submitAnswer("scam"));
  $("btnGenuine").addEventListener("click", () => submitAnswer("genuine"));
  $("nextBtn").addEventListener("click", nextQuestion);
  $("retryBtn").addEventListener("click", startQuiz);
});