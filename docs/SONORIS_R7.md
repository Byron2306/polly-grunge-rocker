# Rat Hole listening test

Choose Duo and Encore. Compare Band Mix against Host Mix, then switch each player off separately. The MP3 link in the game always opens the original recording. In the campaign Jax joins on Duo start and bass enters after the first club round. Solo leaves both parts out.

Run `python sonoris/guests.py` from the project root using NumPy, SciPy and FFmpeg. Both hosts are 80 seconds in 4/4 at constant tempo. The offline renderer reads their Pattern Maps for section and drum timing. The Punk part adds syncopation and fills. The Doom part uses compressed and distorted low frequencies from each stereo master with phrase envelopes. These choices are experimental. The master still includes its own drums and bass.

Each guest MP3 packs two mono parts, drums left and bass right. Web Audio splits them onto separate gain nodes and centers both. The HTML audio player remains the combat clock. The guest clock follows playback, realigns after seeks and corrects drift above 55 ms. There is no sample-accurate guarantee between the two clocks. Devices without Web Audio keep the host mix. Muting guests only affects music. No player training, learned placement or live genre compilation is implemented.
