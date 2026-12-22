"""把 piano\111.wav 转成 piano\output.mid。

路径一律相对「本脚本所在目录」解析，不依赖启动时的工作目录。
在任何目录下都能跑：
    C:\Python315\python.exe D:\dsh-workspace\piano\piano_transcription.py
"""

from pathlib import Path

import librosa

from piano_transcription_inference import PianoTranscription, sample_rate
input_file = input("please input the filename (without extension): ")

HERE = Path(__file__).resolve().parent
WAV_PATH = HERE / f"{input_file}.wav"
MIDI_PATH = HERE / f"{input_file}.mid"

print(f"input : {WAV_PATH}")
print(f"output: {MIDI_PATH}")

transcriptor = PianoTranscription(device="cpu")

# 不用包里的 load_audio：它内部走 librosa.core.audio.util.buf_to_float，
# 而本机 librosa 是 1.0.1，那个路径已经没了（AttributeError）。
# 这里自己读成 float32 / 单声道 / 16 kHz，正是模型要的输入。
audio, _ = librosa.load(str(WAV_PATH), sr=sample_rate, mono=True, dtype="float32")
print(f"loaded {audio.shape[0] / sample_rate:.1f}s audio @ {sample_rate} Hz")

transcriptor.transcribe(audio, str(MIDI_PATH))

print("done")
