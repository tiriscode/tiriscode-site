TextVoice — third-party components and credits
==============================================

TextVoice integrates the Pocket TTS subset of marmalade-tts-android
(https://github.com/maxwhipw/marmalade-tts-android). The original source is
copyright (c) 2026 marmalade-tts contributors, licensed under MIT.
TextVoice integrates selected Kotlin engine files and adapts their installation,
playback and voice selection to its reader. The original MIT notice is in LICENSE.

The unmodified upstream NOTICE.md and runtime-libraries.md describe the
FULL Marmalade application, not the smaller TextVoice build. TextVoice
does not include Marmalade's eSpeak NG, Open JTalk/MeCab, Kokoro, Kitten,
AudioSeal, web article extraction or full UI. In particular, the upstream
statement about GPL-3.0-or-later arising from eSpeak NG is not a statement
about TextVoice. This does not determine the license of TextVoice's own code.

Components integrated in this project:
- Marmalade Pocket runtime and catalog: MIT, see LICENSE.
- Kyutai Pocket TTS design/source: MIT, see pocket.txt.
- ONNX Runtime Android 1.26.0: MIT, see onnxruntime.txt and
  onnxruntime-third-party-notices.txt (including its own bundled components).
- Apache Commons Compress 1.27.1, Kotlin and Kotlin Coroutines 1.9.0:
  Apache 2.0, see Apache-2.0.txt. The upstream notices cover Commons
  IO, Lang and Codec; the resolved APK dependency graph is authoritative.
- German text normalizer derived from misaki: Apache 2.0, credit and details
  in kokoro-de.md. TextVoice does not ship the Kokoro engine.
- Shared voice latent data: individual CC0-1.0 and CC BY 4.0 terms,
  source, credits, and transformations in pocket-voices.md. The latents are
  the original Marmalade asset, unchanged in TextVoice.

Downloaded models
-----------------
Models are fetched on user request from the original Marmalade engine
release v35, not hosted or redistributed by TextVoice. The model weights
are CC BY 4.0 and were converted/adapted by the named upstream contributors.
Pocket TTS by Kyutai: https://huggingface.co/kyutai/pocket-tts
Marmalade model builds: https://github.com/maxwhipw/marmalade-tts-android-engines
Detailed model credits, source weights, transformations, German/Japanese
training-data credits and individual voice licenses are in pocket-tts.md
and pocket-voices.md. No voice-cloning capability is provided. Hindi is
not offered since this exact upstream asset lacks its consented voice latents.

License links:
MIT: https://opensource.org/license/mit
Apache 2.0: https://www.apache.org/licenses/LICENSE-2.0
CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
CC BY attribution, source and changes are recorded in the included notices.
No additional license is granted for TextVoice's original code by this notice.
