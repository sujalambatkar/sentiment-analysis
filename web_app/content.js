"use strict";
/*
 * All the words students read, kept in one place so a teacher can edit them.
 * [[word]] in a sentence becomes a tooltip. It must match a GLOSSARY entry.
 */
const PAGES = [
  { id: "understand", step: 1, nav: "1 Problem", title: "Step 1: What is the problem?", big: "Computers cannot see a smile or hear a voice, so they need help to understand feelings in text.",
    tools: ["Python", "IMDB dataset"],
    points: [
      "When you talk to a friend, you can see their face and hear their voice. That tells you how they feel.",
      "A text message has no face and no voice. “Fine.” could mean happy or annoyed.",
      "Websites get thousands of reviews every day. Nobody can read them all.",
      "Our problem: can a computer read a movie review and tell if the writer liked the movie? This is called [[sentiment analysis]].",
      "Try the messages on the right. Even you will find some of them hard!",
    ] },
  { id: "solution", step: 2, nav: "2 Solution", title: "Step 2: How can technology solve it?", big: "Show the computer many examples with answers, and it finds the patterns by itself.",
    tools: ["Python", "TensorFlow / Keras", "IMDB dataset"],
    points: [
      "Idea: show the computer lots of reviews where we already know the answer (“good” or “bad”). Reviews with answers are called [[labelled data]].",
      "The computer looks for [[pattern]]s. For example, the word “love” shows up more in happy reviews.",
      "You understand feelings because you have lived life. The computer has none of that. It only has patterns in the examples.",
      "After it learns, it can sort thousands of reviews in seconds.",
      "Count some words on the right to see the patterns with your own eyes. These counts are real.",
      "Our simple model throws away punctuation like “!!!”, so it cannot use that clue.",
      "This whole area of teaching computers to work with human language is called [[NLP]]. The wheel on the right shows its 8 stages.",
    ] },
  { id: "data", step: 3, sub: "a", nav: "3a Data", title: "Step 3a: Get the data ready", big: "Turn words into numbers, and split the reviews into a textbook, a practice test and a final exam.",
    tools: ["IMDB dataset", "NLTK RegexpTokenizer", "NumPy", "Word index", "Padding", "Train / validation / test split"],
    points: [
      "First we load real movie reviews from [[IMDB]]. Every review is marked good or bad.",
      "We check the balance. If there were way more good reviews than bad ones, the computer would just guess “good” every time.",
      "We split the reviews into three piles. Think of school: the [[training set]] is your textbook, the [[validation set]] is a practice test, and the [[test set]] is the final exam.",
      "A computer can only work with numbers. So every word gets a number from the [[word index]], like a student ID.",
      "Every review must be the same length. We fill short ones with zeros. This is [[padding]].",
    ] },
  { id: "train", step: 3, sub: "b", nav: "3b Training", title: "Step 3b: Teach the computer", big: "The computer guesses, checks how wrong it was, fixes itself a little, and repeats many times.",
    tools: ["TensorFlow / Keras", "TensorFlow.js", "Embedding layer", "GlobalAveragePooling1D", "Dense + ReLU / Sigmoid", "Adam and cross-entropy", "Matplotlib"],
    points: [
      "We build a [[neural network]]. It is a stack of 4 layers. Each layer does one small job, like stations on an assembly line.",
      "Layer 1, the [[embedding]]: every word gets 16 numbers that describe it. Words used in similar ways get similar numbers.",
      "Layer 2: it averages the numbers of all the words, so one whole review becomes just 16 numbers.",
      "Layers 3 and 4, the [[dense layer]]s: they turn those 16 numbers into one [[probability]] between 0 and 1. Close to 1 means “good review”.",
      "Training works like flashcards. One [[epoch]] is one full pass through all the cards. After each small [[batch]] of cards, the computer checks how wrong it was (the [[loss]]) and fixes itself a little.",
      "Watch the charts. If the blue line keeps improving but the orange line stops, the computer is memorising the cards instead of learning. This is [[overfitting]].",
    ] },
  { id: "evaluate", step: 3, sub: "c", nav: "3c Evaluation", title: "Step 3c: Give it the final exam", big: "Test it on reviews it has never seen to find out if it really learned.",
    tools: ["TensorFlow / Keras", "TensorFlow.js", "Train / validation / test split", "Saving / loading a model"],
    points: [
      "Now the final exam: the [[test set]]. The computer has never seen these reviews.",
      "[[accuracy]] means the share of reviews it got right. This number is measured live, on your computer. Nobody typed it in.",
      "The course slide says “more than 85%”. Your number may be a bit different because we use fewer reviews so it runs fast in a browser.",
      "Look at the mistakes. They show what the computer has not learned yet.",
      "Press Save. Saving means we can use the trained model later without training again.",
      "In Python the program ends here. In a browser the page just stays open.",
    ] },
  { id: "implement", step: 4, nav: "4 Testing", title: "Step 4: Use it on your own sentences", big: "Your sentence becomes numbers, and the model gives back a score from 0 (bad) to 1 (good).",
    tools: ["TensorFlow.js", "NLTK RegexpTokenizer", "Word index", "Padding", "Saving / loading a model"],
    points: [
      "First we load the saved model. We do not train it again.",
      "Type any sentence. It goes through the same steps as the training reviews.",
      "The sentence is cut into words ([[token]]s), each word becomes a number, and the list is padded with zeros.",
      "The model gives a [[probability]]. If it is 0.5 or more, the answer is “good review”. If it is less, “bad review”.",
      "The model can be wrong! Try sarcasm, made-up words and very short sentences, and see what happens.",
    ] },
  { id: "nlp", nav: "Decoding NLP", title: "Decoding – NLP" },
  { id: "tools", nav: "Tech Stack", title: "Tech Stack: the tools we used" },
  { id: "glossary", nav: "Glossary", title: "Glossary: words to know" },
];

const GLOSSARY = {
  "accuracy": "The share of answers the computer got right. 87% means about 87 right out of every 100.",
  "batch": "A small handful of examples. The computer looks at one batch, then fixes itself a little.",
  "dense layer": "A layer where every input is connected to every unit. The computer learns how strong each connection should be.",
  "embedding": "A list of numbers that stands for a word. Like a stats card for a player: similar players get similar cards.",
  "epoch": "One full lap through all the training examples, like going through a whole stack of flashcards once.",
  "IMDB": "The Internet Movie Database. Our data has 50,000 reviews that people marked as positive or negative.",
  "labelled data": "Examples that come with the right answer, like a worksheet with an answer key.",
  "loss": "A score for how wrong the computer is. Lower is better. Zero would mean no mistakes.",
  "neural network": "A program made of layers of simple maths. It learns by slowly changing the numbers inside.",
  "NLP": "Natural Language Processing: teaching computers to work with human language.",
  "overfitting": "When the computer memorises its training examples, like memorising answers instead of understanding. It then does badly on new questions.",
  "padding": "Adding zeros to the end so every review has the same length, like filling empty seats.",
  "pattern": "Something that keeps repeating in the data.",
  "probability": "A number from 0 to 1 that says how likely something is. 0.9 means very likely, 0.1 means very unlikely.",
  "sentiment analysis": "Working out the feeling in a piece of text: happy, unhappy or in between.",
  "test set": "Reviews kept secret until the end, used as the final exam.",
  "token": "One piece of text. In our lab, one word.",
  "training set": "The reviews the computer learns from, like a textbook.",
  "validation set": "Reviews used as a practice test during training. The computer does not learn from them.",
  "word index": "A big list that gives every word its own number, like student IDs.",
};

/* what, why, pages that use it, the equivalent line in Python and JavaScript */
const TOOLS = {
  "Python": ["A popular programming language.", "The course programs train.py and test.py are written in it. You can read that code next to the JavaScript.", ["understand", "solution"], "from tensorflow.keras.datasets import imdb", "// The browser runs JavaScript instead"],
  "TensorFlow / Keras": ["A toolkit for building and training neural networks. Keras is the easy-to-use part.", "It gives us ready-made commands: Sequential, compile, fit, evaluate, predict, save and load.", ["solution", "train", "evaluate"], "model = Sequential()", "const model = tf.sequential();"],
  "TensorFlow.js": ["The same toolkit, but for JavaScript, so it runs inside your browser.", "This is what really runs on this page. The layer names match Keras, so what you learn here carries over.", ["train", "evaluate", "implement"], "model.add(Dense(1, activation=\"sigmoid\"))", "model.add(tf.layers.dense({ units: 1, activation: \"sigmoid\" }));"],
  "IMDB dataset": ["50,000 movie reviews, each marked positive or negative.", "A computer can only learn from examples that come with the right answer.", ["solution", "data"], "(x_train, y_train), (x_test, y_test) = imdb.load_data(num_words=88000)", "await loadScript(\"data/imdb-subset.js\");"],
  "NLTK RegexpTokenizer": ["A tool that cuts text into words using a pattern.", "The pattern \\w+ keeps letters and digits and throws away spaces and punctuation. So “don't!” becomes “don” and “t”.", ["data", "implement"], "tokens = RegexpTokenizer(r'\\w+').tokenize(text)", "text.match(/[\\p{L}\\p{N}_]+/gu)"],
  "NumPy": ["A Python tool for working with big grids of numbers.", "Computers cannot do maths on words, so text must become numbers first. Here we use TensorFlow's version of the same idea, called tensors.", ["data"], "x_train  # a NumPy array of word IDs", "tf.tensor2d(ids, [rows, length], \"int32\")"],
  "Word index": ["A table that gives every word a number. Special ones: 0 = padding, 1 = start of review, 2 = unknown word, 3 = unused.", "Real words start at 4, to leave room for the special numbers.", ["data", "implement"], "word_index = {k: (v + 3) for k, v in word_index.items()}", "wordIndex.set(word, i + 1 + 3);"],
  "Padding": ["Making every list the same length by adding zeros.", "The model reads reviews as a neat rectangle of numbers, so every row must be the same length.", ["data", "implement"], "pad_sequences(x_train, value=0, padding=\"post\", maxlen=250)", "ML.padSequences(sequences, 200)"],
  "Embedding layer": ["A table that holds a short list of numbers for every word.", "The computer works out these numbers itself, so words used in similar ways end up with similar numbers.", ["train"], "model.add(Embedding(88000, 16))", "tf.layers.embedding({ inputDim: 10000, outputDim: 16 })"],
  "GlobalAveragePooling1D": ["A layer that averages the numbers of all the words in a review.", "It squeezes a whole review down to 16 numbers. It ignores word order, which is why “not good” is hard for it.", ["train"], "model.add(GlobalAveragePooling1D())", "tf.layers.globalAveragePooling1d({})"],
  "Dense + ReLU / Sigmoid": ["Dense layers are fully connected. ReLU changes any negative number to 0. Sigmoid squashes any number into the range 0 to 1.", "ReLU helps the layer learn mixed-up patterns. Sigmoid gives us a probability we can read.", ["train"], "model.add(Dense(16, activation=\"relu\"))", "tf.layers.dense({ units: 16, activation: \"relu\" })"],
  "Adam and cross-entropy": ["Cross-entropy is the score for how wrong a guess was. Adam is the method that fixes the model's numbers.", "A confident wrong answer costs a lot. Adam makes many small fixes to bring that cost down.", ["train"], "model.compile(optimizer=\"adam\", loss=\"binary_crossentropy\", metrics=[\"accuracy\"])", "model.compile({ optimizer: \"adam\", loss: \"binaryCrossentropy\", metrics: [\"accuracy\"] });"],
  "Train / validation / test split": ["Three separate piles of reviews: learn, practice test, final exam.", "If you test on reviews the model already saw, it is like taking an exam when you already know the answers.", ["data", "evaluate"], "x_val = train_data_padded[:10000]", "toTensors(data.val, data.maxLen)"],
  "Matplotlib": ["A Python tool for drawing charts.", "The course uses it to plot loss and accuracy. This page draws the same charts itself.", ["train"], "plt.plot(epochs, loss, 'bo', label='Training loss')", "lineChart(element, \"Loss\", history.loss, history.valLoss)"],
  "Saving / loading a model": ["Saving writes everything the model learned to a file. Loading reads it back.", "Training is slow and happens once. Using the model is fast and can happen many times.", ["evaluate", "implement"], "Model.save(\"SentimentAnalysisModel.keras\")", "await model.save(\"indexeddb://SentimentAnalysisModel\");"],
};

/* Python from train.py / test.py, paired with a "//@name" block in ml.js */
const CODE = {
  data: [
    ["wordindex", "word_index = imdb.get_word_index()\nword_index = {k: (v + 3) for k, v in word_index.items()}\nword_index[\"<PAD>\"] = 0\nword_index[\"<START>\"] = 1\nword_index[\"<UNK>\"] = 2"],
    ["tokenize", "tokenizer = RegexpTokenizer(r'\\w+')\ncleaned_data = tokenizer.tokenize(data)\n# then word.lower()"],
    ["encode", "enconded_data = [1]\nfor word in x:\n  if word.lower() in word_index:\n    enconded_data.append(word_index[word.lower()])\n  else:\n    enconded_data.append(2)"],
    ["pad", "train_data_padded = pad_sequences(x_train,\n  value=word_index[\"<PAD>\"], padding=\"post\", maxlen=250)"],
    ["tensors", "x_val = train_data_padded[:10000]\nx_training = train_data_padded[10000:]\ny_val = y_train[:10000]\ny_training = y_train[10000:]"],
  ],
  train: [
    ["build", "model = Sequential()\nmodel.add(Embedding(88000, 16))\nmodel.add(GlobalAveragePooling1D())\nmodel.add(Dense(16, activation=\"relu\"))\nmodel.add(Dense(1, activation=\"sigmoid\"))"],
    ["compile", "model.compile(optimizer=\"adam\",\n  loss=\"binary_crossentropy\", metrics=[\"accuracy\"])\nprint(model.summary())"],
    ["fit", "fitModel = Model.fit(x_training, y_training, epochs=20,\n  batch_size=512, validation_data=(x_val, y_val), verbose=1)"],
  ],
  evaluate: [
    ["evaluate", "results = Model.evaluate(test_data_padded, y_test)\nprint(\"Loss: \", results[0])\nprint(\"Accuracy: \", results[1])"],
    ["save", "Model.save(\"SentimentAnalysisModel.keras\")\nexit()"],
  ],
  implement: [
    ["load", "text_model = keras.models.load_model(\"SentimentAnalysisModel.keras\")"],
    ["tokenize", "cleaned_data = RegexpTokenizer(r'\\w+').tokenize(data)"],
    ["encode", "enconded_data = [1]\nfor word in x:\n  if word.lower() in word_index:\n    enconded_data.append(word_index[word.lower()])\n  else:\n    enconded_data.append(2)"],
    ["predict", "processed_data = keras.preprocessing.sequence.pad_sequences(\n  [enconded_data], value=word_index['<PAD>'], padding='post', maxlen=250)\npredict = text_model.predict(processed_data)"],
    ["decide", "if predict[0] >= 0.5:\n  result = [1, \"good review\"]\nelse:\n  result = [0, \"bad review\"]"],
  ],
};

const QUIZZES = {
  understand: { q: "Why is it hard to know how someone feels from a text message?",
    options: ["The text has no face or voice tone to show the feeling", "Text messages are always too long", "Computers cannot store words"], answer: 0,
    why: "Without a face or a voice, the same words can mean different things." },
  solution: { q: "How does the computer learn which reviews are good?",
    options: ["It watches the movies", "It finds patterns in examples that come with answers", "A person writes a rule for every possible sentence"], answer: 1,
    why: "It sees many examples with the right answer and learns which words usually go with each." },
  evaluate: { q: "Why do we test the model on reviews it did not train on?",
    options: ["To make training faster", "To check that it really learned, not just memorised", "Because those reviews are shorter"], answer: 1,
    why: "A model can memorise its training reviews. New reviews show what it really learned." },
  implement: { q: "The model gives 0.83 for a sentence. What is its answer?",
    options: ["bad review", "good review", "It cannot decide"], answer: 1,
    why: "0.83 is higher than 0.5, so the answer is “good review”." },
};

const PRESETS = [
  ["Course example", "The movie was great!"],
  ["Clearly unhappy", "This was the worst film I have ever seen. The plot was boring and the acting was awful."],
  ["Clearly happy", "A wonderful story with excellent acting. I loved it and I will watch it again."],
  ["Sarcasm", "Oh brilliant, another amazing film where absolutely nothing happens for two wonderful hours."],
  ["Unknown words", "The flibbertigibbet zorptastic quizzaciously blorped!"],
  ["Tricky “not”", "This film was not good"],
  ["Very short", "Fine."],
];

const MESSAGES = [
  ["Great. Another Monday.", "“Great” sounds happy, but most people hear a complaint. That is sarcasm: saying the opposite of what you mean."],
  ["Fine.", "It could mean “all good” or “I am annoyed”. One word does not give enough clues."],
  ["I cannot believe you did that!!!", "Is the writer thrilled or angry? Without a face or voice, we cannot tell."],
  ["I love this song, I have played it all day.", "Most people agree this one is happy. Clear words make it easy."],
];

// Short raw reviews quoted from the Stanford aclImdb training folder ([...] marks a cut).
const RAW_REVIEWS = [
  [1, "Liked Stanley & Iris very much. Acting was very good. Story had a unique and interesting arrangement. [...] Characters were very convincing and felt like you could understand their feelings. Very enjoyable movie."],
  [0, "Nine minutes of psychedelic, pulsating, often symmetric abstract images, are enough to drive anyone crazy. I did spot a full-frame eye at the start, and later some birds silhouetted against other colors. It was just not my cup of tea. It's about 8½ minutes too long."],
];

const WHEEL = [
  ["1. Collect text", "Gather sentences and reviews."],
  ["2. Clean it up", "Make it lowercase and cut it into words."],
  ["3. Turn words into numbers", "Computers need numbers."],
  ["4. Pick useful clues", "Keep what helps, such as common words."],
  ["5. Choose a model and train it", "Let it learn from examples."],
  ["6. Use it", "Try it on new text."],
  ["7. Make it run well", "Make it faster and smoother."],
  ["8. Improve and repeat", "Study the mistakes, then try again."],
];
