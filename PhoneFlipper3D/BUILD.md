# Phone Flipper 3D Android build

The Godot 4.3 project source archive is stored in the three ordered parts:
- `source-part-00.b64`
- `source-part-01.b64`
- `source-part-02.b64`

The GitHub Actions workflow concatenates these parts, validates and unpacks the original ZIP, installs the Android export dependencies, then exports a debug-signed `PhoneFlipper3D.apk`.

Workflow: **Build Phone Flipper 3D APK**.
The APK is uploaded as the `PhoneFlipper3D-APK` artifact on each successful run.
