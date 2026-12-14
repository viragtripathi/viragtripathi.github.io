// The captions are also the recording script. Keep the keys stable for the audio files.
window.chatbotScenes = [
  {
    key:'numbers', label:'Numbers', lesson:'ai-ml-genai',
    title:'Start with two numbers.',
    text:'How does a little arithmetic turn into a conversation? Start with one plus one. Two inputs go in, and one number comes out.',
    note:'This is the smallest piece of our example. Next, let one input count more than the other.'
  },
  {
    key:'weights', label:'Weights', lesson:'neural-networks',
    title:'Give one input more say.',
    text:'Multiply the first input by a number called a weight. A weight of two doubles its contribution. A negative weight reverses it.',
    note:'Move the slider. The second input still contributes one, whatever you do to the first.'
  },
  {
    key:'neuron', label:'Neuron', lesson:'neural-networks',
    title:'Build a single neuron.',
    text:'A neuron adds up weighted inputs and a bias. Then it applies a rule. Ours passes positive numbers through and turns negative ones into zero.',
    note:'We set the bias to −1. Slide the weight below zero to see this activation rule, called ReLU, in action.'
  },
  {
    key:'network', label:'Network', lesson:'neural-networks',
    title:'Connect the neurons.',
    text:'Now wire neurons together in layers. Each layer uses the last layer’s outputs as its inputs. Together they can learn much more complicated patterns.',
    note:'Each line carries a value multiplied by its own weight. Trace the signals across this small network.'
  },
  {
    key:'tokens', label:'Tokens', lesson:'tokens-and-embeddings',
    title:'Turn text into numbers.',
    text:'A tokenizer splits text into pieces called tokens. Each token gets an ID. That ID looks up a list of learned numbers called an embedding.',
    note:'Pick a token to look up its row. These example tokens are whole words. Real ones can also be word fragments or punctuation.'
  },
  {
    key:'attention', label:'Attention', lesson:'attention',
    title:'Which words matter?',
    text:'A transformer uses attention to mix clues from earlier tokens. Change night to noon. Now the same words, “the sky is,” suggest a different ending.',
    note:'The curves illustrate how one attention head might connect “is” to the context. A transformer combines many heads and layers.'
  },
  {
    key:'training', label:'Training', lesson:'model-training',
    title:'Learn from a mistake.',
    text:'During training, the model predicts the next token. It compares its guess with the text, then adjusts its weights to make that token more likely.',
    note:'Our two-choice model starts unsure. Each training step uses the same example. It can memorize this sentence without learning about the sky.'
  },
  {
    key:'reply', label:'Prediction', lesson:'decoding',
    title:'One token at a time.',
    text:'When you ask a question, the model scores possible next tokens. It picks one, adds it to the text, and repeats, usually keeping its weights fixed.',
    note:'Try a few steps. This scripted example always picks the most likely option. A real decoder can also sample less likely tokens.'
  },
  {
    key:'chat', label:'Chatbot', lesson:'transformers',
    title:'Put it in a conversation.',
    text:'Further training with examples and feedback helps a model follow instructions. A chatbot like ChatGPT brings in the conversation so far. Even a fluent answer can be wrong.',
    note:'Try the follow-up. “What about noon?” makes sense because of the earlier question. These replies are examples, generated here from a fixed script.'
  }
];
