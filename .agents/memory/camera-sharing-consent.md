---
name: Camera permission and photo sharing
description: Keep native camera permission separate from third-party processing consent.
---
Use only Apple's native camera permission prompt before opening the camera. Ask for separate one-time third-party photo-processing consent after capture and before upload, allowing the user to decline sharing.

**Why:** The user supplied Apple's rejection of a dismissible custom pre-permission message and explicitly approved separating photo-sharing consent from camera access.

**How to apply:** Do not reintroduce custom camera permission pre-prompts. Preserve the upload consent guard on retries as well as new scans; declining sharing must send no photo.
