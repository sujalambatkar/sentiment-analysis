"use strict";
/*
 * All the words students read, kept in one place so a teacher can edit them.
 * [[word]] in a sentence becomes a tooltip. It must match a GLOSSARY entry.
 */
const PAGES = [
  { id: "understand", step: 1, nav: "1 Problem", title: "Step 1: Understand the problem",
    tools: ["Python", "IMDB dataset"],
    points: [
      "When we talk face to face, we use a smile or a voice tone to show how we feel.",
      "Written text has no face and no tone. A short message can be read in two ways.",
      "Websites get thousands of reviews and comments. Nobody has time to read them all.",
      "Our problem: can a computer read a movie review and work out if it is good or bad? This is called [[sentiment analysis]].",
      "Try the messages on the right. Notice how hard some are, even for you.",
    ] },
  { id: "solution", step: 2, nav: "2 Solution", title: "Step 2: Find the solution using technology",
    tools: ["Python", "TensorFlow / Keras", "IMDB dataset"],
    points: [
      "We can teach an AI to understand text using examples that already have the right answer. These are [[labelled data]].",
      "The AI learns to sort feelings into groups. Our model uses two: good review and bad review.",
      "Once trained, it can sum up lots of feedback very quickly.",
      "People understand feelings from life experience: we know what words mean and we notice jokes.",
      "A computer learns [[pattern]]s instead. Words like “love” show up more in happy reviews, and “hate” more in unhappy ones. Test this with real reviews on the right.",
      "Punctuation such as “!!!” can also carry feeling. Our simple model removes punctuation, so it cannot use that clue.",
      "This kind of work is part of [[NLP]]. The wheel on the right shows its stages.",
    ] },
  { id: "data", step: 3, sub: "a", nav: "3a Data", title: "Step 3a: Train the model, data acquisition",
    tools: ["IMDB dataset", "NLTK RegexpTokenizer", "NumPy", "Word index", "Padding", "Train / validation / test split"],
    points: [
      "Load real movie reviews from the [[IMDB]] dataset. Each one is labelled good or bad.",
      "Check the balance. Equal numbers stop the model from favouring one side.",
      "Split the reviews into three groups: [[training set]] to learn from, [[validation set]] to check progress, and [[test set]] for the final exam.",
      "Computers work with numbers, so each word is swapped for an ID from the [[word index]].",
      "Every review must be the same length. Short ones are filled with zeros. This is [[padding]].",
    ] },
  { id: "train", step: 3, sub: "b", nav: "3b Training", title: "Step 3b: Train the model, the technique",
    tools: ["TensorFlow / Keras", "TensorFlow.js", "Embedding layer", "GlobalAveragePooling1D", "Dense + ReLU / Sigmoid", "Adam and cross-entropy", "Matplotlib"],
    points: [
      "Build a [[neural network]] with four layers, the same as the course program.",
      "The [[embedding]] layer turns each word ID into 16 numbers that describe the word.",
      "Pooling averages those numbers, so each review becomes one list of 16 numbers.",
      "Two [[dense layer]]s turn that list into one [[probability]] from 0 to 1.",
      "In each [[epoch]] the model reads all the training reviews once. After each small [[batch]] it measures its mistakes (the [[loss]]) and adjusts itself.",
      "Watch the charts. If training keeps getting better but validation gets worse, the model is [[overfitting]].",
    ] },
  { id: "evaluate", step: 3, sub: "c", nav: "3c Evaluation", title: "Step 3c: Train the model, evaluation",
    tools: ["TensorFlow / Keras", "TensorFlow.js", "Train / validation / test split", "Saving / loading a model"],
    points: [
      "Now give the model its exam: the [[test set]]. It has never seen these reviews.",
      "[[accuracy]] is the share of reviews it gets right. The number here is measured now, on your computer.",
      "The course slide says “more than 85%”. Your result can be different, because this page trains on fewer reviews and words.",
      "Look at some mistakes. They show what the model did not learn.",
      "Save the model. Then we can use it later without training again.",
      "In Python the program now exits. In the browser the page just stays open.",
    ] },
  { id: "implement", step: 4, nav: "4 Testing", title: "Step 4: Implement the solution (testing)",
    tools: ["TensorFlow.js", "NLTK RegexpTokenizer", "Word index", "Padding", "Saving / loading a model"],
    points: [
      "Load the saved model. We do not train it again.",
      "Type any sentence. It goes through the same preparation as the training reviews.",
      "Split it into [[token]]s, swap them for IDs, and pad.",
      "The model gives a [[probability]]. 0.5 or more means “good review”. Less means “bad review”.",
      "The model can be wrong. Try sarcasm, made-up words and very short sentences.",
    ] },
  { id: "nlp", nav: "Decoding NLP", title: "Decoding – NLP" },
  { id: "tools", nav: "Tech Stack", title: "Tech Stack" },
  { id: "glossary", nav: "Glossary", title: "Glossary" },
];

const GLOSSARY = {
  "accuracy": "The share of answers the model gets right.",
  "batch": "A small group of examples the model looks at before it adjusts itself.",
  "dense layer": "A layer where every input connects to every unit. Each connection has a weight the model learns.",
  "embedding": "A short list of numbers that stands for a word. Words used in similar ways get similar numbers.",
  "epoch": "One full pass through all the training examples.",
  "IMDB": "Internet Movie Database. The dataset holds 50,000 movie reviews labelled positive or negative.",
  "labelled data": "Examples that come with the correct answer.",
  "loss": "A score for how wrong the model is. Lower is better.",
  "neural network": "A program made of layers of simple sums. It learns by changing the numbers inside those sums.",
  "NLP": "Natural Language Processing: getting computers to work with human language.",
  "overfitting": "When a model memorises its training examples and does worse on new ones.",
  "padding": "Adding zeros so every input has the same length.",
  "pattern": "Something that keeps happening in the data.",
  "probability": "A number from 0 to 1 saying how likely something is.",
  "sentiment analysis": "Working out the feeling or opinion in a piece of text.",
  "test set": "Examples kept hidden until the end, to check the model fairly.",
  "token": "One piece of text, here one word.",
  "training set": "Examples the model learns from.",
  "validation set": "Examples used to check progress during training. The model does not learn from them.",
  "word index": "A list that gives every word its own ID number.",
};

/* what, why, pages that use it, the equivalent line in Python and JavaScript */
const TOOLS = {
  "Python": ["A popular programming language.", "The course programs train.py and test.py are written in it. This page shows that code next to the JavaScript.", ["understand", "solution"], "from tensorflow.keras.datasets import imdb", "// The browser runs JavaScript instead"],
  "TensorFlow / Keras": ["A framework for building and training neural networks. Keras is its friendly set of commands.", "It gives us Sequential, layers, compile, fit, evaluate, predict, save and load.", ["solution", "train", "evaluate"], "model = Sequential()", "const model = tf.sequential();"],
  "TensorFlow.js": ["TensorFlow for JavaScript. It runs inside your browser.", "This is what really runs on this page. The layer names and settings match Keras.", ["train", "evaluate", "implement"], "model.add(Dense(1, activation=\"sigmoid\"))", "model.add(tf.layers.dense({ units: 1, activation: \"sigmoid\" }));"],
  "IMDB dataset": ["50,000 movie reviews, each labelled positive or negative.", "A model can only learn from examples that have the right answer.", ["solution", "data"], "(x_train, y_train), (x_test, y_test) = imdb.load_data(num_words=88000)", "await loadScript(\"data/imdb-subset.js\");"],
  "NLTK RegexpTokenizer": ["A tool that splits text into words using a pattern.", "The pattern \\w+ keeps runs of letters, digits and _. It drops spaces and punctuation, so “don't!” becomes “don” and “t”.", ["data", "implement"], "tokens = RegexpTokenizer(r'\\w+').tokenize(text)", "text.match(/[\\p{L}\\p{N}_]+/gu)"],
  "NumPy": ["A Python library for arrays (grids) of numbers.", "A model cannot multiply words. Text must first become numbers. Keras returns the reviews as NumPy arrays; here we use tensors.", ["data"], "x_train  # a NumPy array of word IDs", "tf.tensor2d(ids, [rows, length], \"int32\")"],
  "Word index": ["A table from each word to a number. <PAD>=0, <START>=1, <UNK>=2 (unknown), <UNUSED>=3.", "Real words are shifted by 3 to make room for these special tokens.", ["data", "implement"], "word_index = {k: (v + 3) for k, v in word_index.items()}", "wordIndex.set(word, i + 1 + 3);"],
  "Padding": ["Making every sequence the same length.", "The model reads reviews in a rectangle of numbers, so every row needs the same length.", ["data", "implement"], "pad_sequences(x_train, value=0, padding=\"post\", maxlen=250)", "ML.padSequences(sequences, 200)"],
  "Embedding layer": ["A table with one small list of numbers (a vector) for every word.", "The numbers are learned, so words used in similar ways end up close together.", ["train"], "model.add(Embedding(88000, 16))", "tf.layers.embedding({ inputDim: 10000, outputDim: 16 })"],
  "GlobalAveragePooling1D": ["Averages all the word vectors into one vector.", "It turns a whole review into 16 numbers. It ignores word order, which is why “not good” is hard.", ["train"], "model.add(GlobalAveragePooling1D())", "tf.layers.globalAveragePooling1d({})"],
  "Dense + ReLU / Sigmoid": ["Fully connected layers. ReLU turns negatives into 0. Sigmoid squashes any number to between 0 and 1.", "ReLU helps the hidden layer learn mixtures. Sigmoid gives one probability.", ["train"], "model.add(Dense(16, activation=\"relu\"))", "tf.layers.dense({ units: 16, activation: \"relu\" })"],
  "Adam and cross-entropy": ["Binary cross-entropy scores how wrong each guess is. Adam decides how to nudge the numbers.", "A confident wrong answer costs a lot. Adam makes many small corrections to lower that cost.", ["train"], "model.compile(optimizer=\"adam\", loss=\"binary_crossentropy\", metrics=[\"accuracy\"])", "model.compile({ optimizer: \"adam\", loss: \"binaryCrossentropy\", metrics: [\"accuracy\"] });"],
  "Train / validation / test split": ["Three separate groups of reviews.", "Testing on seen reviews is like an exam where you already know the answers.", ["data", "evaluate"], "x_val = train_data_padded[:10000]", "toTensors(data.val, data.maxLen)"],
  "Matplotlib": ["A Python library for drawing charts.", "The course plots loss and accuracy with it. This page draws the same charts itself.", ["train"], "plt.plot(epochs, loss, 'bo', label='Training loss')", "lineChart(element, \"Loss\", history.loss, history.valLoss)"],
  "Saving / loading a model": ["Writing the learned numbers to a file and reading them back.", "Training is slow and done once. Using the model is quick and done many times.", ["evaluate", "implement"], "Model.save(\"SentimentAnalysisModel.keras\")", "await model.save(\"indexeddb://SentimentAnalysisModel\");"],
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
  understand: { q: "Why is it hard to know the feeling in a text message?",
    options: ["Text has no facial expression or voice tone", "Text is always too long", "Computers cannot store words"], answer: 0,
    why: "Without a face or tone, the same words can mean different things." },
  solution: { q: "How does the computer learn which reviews are good?",
    options: ["It watches the films", "It finds patterns in labelled examples", "Someone writes a rule for every sentence"], answer: 1,
    why: "It sees many examples with answers and picks up which words go with each." },
  evaluate: { q: "Why do we test with reviews the model did not train on?",
    options: ["To make training faster", "To check it can handle new text, not just remember old text", "Because those reviews are shorter"], answer: 1,
    why: "A model can memorise. Only new examples show what it really learned." },
  implement: { q: "The model outputs 0.83 for a sentence. What is the decision?",
    options: ["bad review", "good review", "It cannot decide"], answer: 1,
    why: "0.83 is at least 0.5, so it is a good review." },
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
  ["Great. Another Monday.", "“Great” sounds happy, but most readers hear a complaint. That is sarcasm."],
  ["Fine.", "It could mean “all good” or “I am annoyed”. One word is not enough."],
  ["I cannot believe you did that!!!", "Delighted or angry? Without a face or voice, we cannot tell."],
  ["I love this song, I have played it all day.", "Most people agree this one is happy. Clear words help."],
];

// Short raw reviews quoted from the Stanford aclImdb training folder ([...] marks a cut).
const RAW_REVIEWS = [
  [1, "Liked Stanley & Iris very much. Acting was very good. Story had a unique and interesting arrangement. [...] Characters were very convincing and felt like you could understand their feelings. Very enjoyable movie."],
  [0, "Nine minutes of psychedelic, pulsating, often symmetric abstract images, are enough to drive anyone crazy. I did spot a full-frame eye at the start, and later some birds silhouetted against other colors. It was just not my cup of tea. It's about 8½ minutes too long."],
];

const WHEEL = [
  ["Text input and data collection", "Gather sentences and reviews."],
  ["Preprocessing", "Clean and split the text."],
  ["Representation", "Turn words into numbers and vectors."],
  ["Feature selection", "Keep the useful information, such as common words."],
  ["Model selection and training", "Choose a model and let it learn."],
  ["Deployment and inference", "Use the trained model on new text."],
  ["Execution and optimization", "Make it run well and fast."],
  ["Iteration and improvement", "Study mistakes, then improve and repeat."],
];
