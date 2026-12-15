// Captions double as the recording script, just as in the chatbot guide.
window.activationScenes = [
  {
    key:'activation-line', label:'One line', lesson:'neural-networks',
    title:'Can you separate the dots?',
    text:'Imagine a pond surrounded by a walking trail. The dots are in the water. The diamonds are on the trail. Can you draw one straight line that keeps them apart?',
    note:'Move the line with the bias slider. The shaded side predicts water. A cross marks a mistake. Even if you turned the line, the trail would still surround the pond.'
  },
  {
    key:'activation-stack', label:'More layers', lesson:'neural-networks',
    title:'What if we stack six layers?',
    text:'Each layer multiplies and adds. Double a number, add one, then triple the result. You could just multiply by six and add three. The line can move, but it stays straight.',
    note:'Try adding layers to the pond model. A weighted sum plus a bias is called an affine function. Any stack of these simplifies to one weighted sum and one bias.'
  },
  {
    key:'activation-hinge', label:'ReLU', lesson:'neural-networks', demoDelay:2650,
    title:'Give a neuron a bend.',
    text:'Here’s a tiny change. If the number is negative, return zero. Otherwise, keep it. This activation function is called ReLU. Slide across zero and watch the slope change.',
    note:'ReLU stands for rectified linear unit. Its graph has two straight pieces with different slopes. That bend makes the whole function nonlinear.'
  },
  {
    key:'activation-shore', label:'A shoreline', lesson:'neural-networks', demoDelay:3000, demoInterval:1750,
    title:'Put the bends together.',
    text:'Point four neurons in different directions. Each responds to one side of the pond. Add their outputs and you can enclose the water. Try eight neurons, then turn the activation off.',
    note:'With ReLU, opposite neurons measure distance along an axis. Without it, our opposite pairs cancel. Switch to the height view to see how the score rises away from the center.'
  },
  {
    key:'activation-train', label:'Training', lesson:'model-training', demoDelay:3000,
    title:'Let the examples teach it.',
    text:'We chose the bends by hand. Now let the model learn where to draw the shoreline. Each training step measures the error and adjusts the final weight and bias. Watch the mistakes disappear.',
    note:'Each step uses gradient descent. Backpropagation tells us how the loss changes with each parameter. These are training points. A perfect score here tells us nothing certain about a new pond.'
  }
];
