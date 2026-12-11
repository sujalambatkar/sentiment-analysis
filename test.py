test_reviews = None
results = None

def text_prompt(msg):
  try:
    return raw_input(msg)
  except NameError:
    return input(msg)


from tensorflow import keras
from tensorflow import constant
from nltk.tokenize import RegexpTokenizer

data = None
result = None
text_model = None

data = keras.datasets.imdb

word_index = data.get_word_index()
word_index = {k:(v+3) for k, v in word_index.items()}
word_index['<PAD>'] = 0
word_index['<START>'] = 1
word_index['<UNK>'] = 2
word_index['<UNUSED>'] = 3

text_model = keras.models.load_model("SentimentAnalysisModel.keras")

def encode(x):
    global enconded_data
    enconded_data = [1]
    for word in x:
      if word.lower() in word_index:
        enconded_data.append(word_index[word.lower()])
      else:
        enconded_data.append(2)


# function for preprcessing
def loadDataForPrediction(data):
    global processed_data
    tokenizer = RegexpTokenizer(r'\w+')
    cleaned_data = tokenizer.tokenize(data)
    # convert words to integers
    encode(cleaned_data)
    # add padding
    processed_data = keras.preprocessing.sequence.pad_sequences([enconded_data], value=word_index['<PAD>'], padding ='post', maxlen = 250)


def getPredictionsFromModel():
    global result
    predict = text_model.predict(processed_data)
    print(predict)
    if predict[0] >= 0.5:
      result = [1, "good review"]
    else:
      result = [0, "bad review"]


def getResults():
  return result

test_reviews = text_prompt('Enter the Text: ')
loadDataForPrediction(test_reviews)
getPredictionsFromModel()
results = getResults()
print(results)
