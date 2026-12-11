from tensorflow.keras.datasets import imdb
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Embedding, GlobalAveragePooling1D, Dense
from tensorflow.keras.preprocessing.sequence import pad_sequences
import matplotlib.pyplot as plt

# Global variables
train_data_padded = None
test_data_padded = None
x_val = None
x_training = None
y_val = None
y_training = None
y_test = None
Model = None
fitModel = None
results = None
word_index = None

def buildModel():
    model = Sequential()
    model.add(Embedding(88000, 16))
    model.add(GlobalAveragePooling1D())
    model.add(Dense(16, activation="relu"))
    model.add(Dense(1, activation="sigmoid"))
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    print(model.summary())
    return model

def loadAndProcessData():
    global train_data_padded, test_data_padded, word_index
    global x_val, x_training, y_val, y_training, y_test

    num_words = 88000
    (x_train, y_train), (x_test, y_test) = imdb.load_data(num_words=num_words)
    word_index = imdb.get_word_index()
    word_index = {k: (v + 3) for k, v in word_index.items()}
    word_index["<PAD>"] = 0
    word_index["<START>"] = 1
    word_index["<UNK>"] = 2
    word_index["<UNUSED>"] = 3

    train_data_padded = pad_sequences(x_train, value=word_index["<PAD>"], padding="post", maxlen=250)
    test_data_padded = pad_sequences(x_test, value=word_index["<PAD>"], padding="post", maxlen=250)

    x_val = train_data_padded[:10000]
    x_training = train_data_padded[10000:]
    y_val = y_train[:10000]
    y_training = y_train[10000:]

def trainTheModel():
    global fitModel
    fitModel = Model.fit(x_training, y_training, epochs=20, batch_size=512, validation_data=(x_val, y_val), verbose=1)

def evaluateModel():
    global results
    results = Model.evaluate(test_data_padded, y_test)
    print("Loss: ", results[0])
    print("Accuracy: ", results[1])

    history_dict = fitModel.history
    acc = history_dict['accuracy']
    val_acc = history_dict['val_accuracy']
    loss = history_dict['loss']
    val_loss = history_dict['val_loss']
    epochs = range(1, len(acc) + 1)

    plt.plot(epochs, loss, 'bo', label='Training loss')
    plt.plot(epochs, val_loss, 'b', label='Validation loss')
    plt.title('Training and validation loss')
    plt.xlabel('Epochs')
    plt.ylabel('Loss')
    plt.legend()
    plt.show()

    plt.plot(epochs, acc, 'bo', label='Training acc')
    plt.plot(epochs, val_acc, 'b', label='Validation acc')
    plt.title('Training and validation accuracy')
    plt.xlabel('Epochs')
    plt.ylabel('Accuracy')
    plt.legend(loc='lower right')
    plt.show()

def saveModel():
    Model.save("SentimentAnalysisModel.keras")

Model = buildModel()
loadAndProcessData()
trainTheModel()
evaluateModel()
saveModel()
exit()
