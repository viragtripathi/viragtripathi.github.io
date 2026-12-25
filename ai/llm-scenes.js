// Times point into Andrej Karpathy's 2023 talk. The captions and airport story are original.
window.llmScenes = [
  {
    key:'llm-model', label:'Model', lesson:'ai-ml-genai', at:20,
    title:'Can it tell me my gate?',
    text:'A large language model learns patterns from vast amounts of text. It uses those patterns to predict what comes next. It can sound like an airport announcer without ever seeing today’s departure board.',
    note:'Karpathy starts with two files. One stores learned numbers called weights. The other holds the code that uses them to make predictions. Running the model is called inference.',
    demoDelay:3500,demoInterval:4700
  },
  {
    key:'llm-training', label:'Training', lesson:'model-training', at:257,
    title:'Where do the numbers come from?',
    text:'The model sees “Flight 42 boards at” and predicts what comes next. Training software compares that prediction with the actual word, “gate,” and nudges the weights. Repeating this across huge amounts of text is called pretraining.',
    note:'Karpathy uses compression as an analogy. The weights can capture patterns and sometimes memorize text. You can’t unzip them to recover the training library.',
    demoDelay:3700,demoInterval:2400
  },
  {
    key:'llm-predict', label:'Prediction', lesson:'decoding', at:538,
    title:'One piece at a time',
    text:'A piece of text is called a token. The model scores possible next tokens. The app picks one, adds it to the text and asks again. This can produce a convincing gate number even when the model is guessing.',
    note:'Try both endings. These numbers are invented. Even the most likely next token can give you the wrong gate.',
    demoDelay:2600,demoInterval:1800
  },
  {
    key:'llm-assistant', label:'Assistant', lesson:'model-training', at:854,
    title:'How does it learn to help?',
    text:'A base model might continue a list of flights. To teach it to answer questions, trainers show it examples of helpful replies. They can also use human preferences to reward better answers, like admitting when a gate is unknown.',
    note:'Training on example replies is supervised fine-tuning. Reinforcement learning from human feedback, or RLHF, is one way to learn from preferences.',
    demoDelay:4200,demoInterval:4300
  },
  {
    key:'llm-scale', label:'Scale', lesson:'neural-networks', at:1543,
    title:'What does more training buy?',
    text:'Across many training runs, researchers found a pattern. With enough good data, a suitable model and more computation, average prediction errors often fall along a smooth curve. A bigger model can still miss a gate change.',
    note:'Move the slider. Each doubling buys a smaller drop on this illustrative curve. Real scaling laws describe trends across experiments.',
    demoDelay:2000,demoInterval:1800
  },
  {
    key:'llm-tools', label:'Tools', lesson:'tool-calling', at:1663,
    title:'Give it a way to check',
    text:'The assistant can ask the app to check the airline’s system. The app runs the lookup and puts the result into the conversation. Now the model can answer using fresh evidence, without changing any of its weights.',
    note:'Look up the gate, move the flight, then check again. The board is simulated. Notice when the answer falls behind.',
    demoDelay:2300,demoInterval:3800
  },
  {
    key:'llm-system', label:'System', lesson:'agent-workflows', at:2535,
    title:'A model inside a larger app',
    text:'Karpathy compares a model coordinating tools to an operating system. Its context window holds the information it can use right now. The app can bring in a boarding pass, call a calculator or look up a flight.',
    note:'This is a design analogy. The app controls which tools run. Other systems can connect a browser, a code runner or an image generator.',
    demoDelay:3500,demoInterval:4200
  },
  {
    key:'llm-safety', label:'Safety', lesson:'agent-safety', at:2743,
    title:'Who gets to change the booking?',
    text:'A travel page might contain text that tries to steer the assistant. If the app only needs to look up flights, give it permission to read the schedule. Then even a misled assistant cannot change a booking through that tool.',
    note:'Explore three ways things can go wrong. Check the source of a claim and require separate approval for consequential actions.',
    demoDelay:3000,demoInterval:3400
  }
];
