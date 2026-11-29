# Seller Scan: What the Privacy Policy Must Cover

Give this brief to whoever writes the website privacy policy (https://sellerscanpro.com/privacy.html).
It describes what the iOS app actually does as of November 2026. Write the policy in plain English and do not add features or promises that are not listed here.

Fill these in before publishing:
- **[Company or owner name]** and country/state
- **[Effective date]**
- Contact: sellerscanpro@gmail.com (the address used in the app)

---

## 1. What the app is
Seller Scan is an iPhone app. You scan a product with a photo or a barcode, or type a product name. The app shows possible matching products and listed prices from online stores, with links to buy. It has no accounts, no sign-in, and no email or password.

## 2. Information we do NOT collect
- No name, email, phone number, or password
- No GPS or precise location. The app does not request location permission.
- No contacts, and no access to the photo library. Photos are taken with the camera and are not saved to the photo library.
- No advertising, no ad tracking, and no third-party analytics or crash-reporting SDKs
- We do not sell personal information or share it for advertising.

## 3. Information we collect and why

**a) Device customer ID (anonymous)**
- The first time the app opens, it automatically creates a customer ID and a secret device credential, and stores the credential on the phone.
- Our server stores a **hashed** version of that credential and the customer ID in our database (hosted by Supabase).
- Purpose: to recognize the app without an account, enforce the 5 free scans and usage limits, and connect purchases.

**b) Product photos (photo scans only)**
- Before the first photo is uploaded, the app asks for permission. If the user declines, nothing is uploaded. Users can turn this off later in the app under Settings → Photo & Shopping Privacy. Cancelling the camera sends nothing.
- An accepted photo is resized and its metadata (such as location and EXIF data) is removed. It is then uploaded to our server and temporarily stored in private Supabase Storage.
- A signed link that expires within 2 minutes is shared with **SearchApi**, which sends the image to **Google Lens** to identify the product.
- We delete the photo after processing, with automatic cleanup if a deletion fails.
- Advise users not to photograph faces, addresses, receipts, or other private information.

**c) Barcode numbers (barcode scans only)**
- The camera reads the barcode on the phone. Camera frames from barcode scanning are **not** uploaded.
- Only the barcode number is sent through our server to **Barcode Lookup** (barcodelookup.com) to identify the product. Product names found this way may be cached on our server for up to 24 hours. Prices are not cached.

**d) Product search text**
- Product names, whether typed or identified, and the market (US by default) are sent to **SearchApi**, which searches **Google** to find listings and prices.

**e) Scan usage records**
- For each scan we record the customer ID, the time, and whether the scan succeeded. This is used for the 5-free-scan allowance and abuse limits (1,000 scans a month and 10 a minute). These records do not include the photo, the product, or search results.

**f) Purchases and subscriptions**
- Subscriptions (Seller Scan Pro) are bought through **Apple's App Store** and managed by **RevenueCat**.
- RevenueCat receives the anonymous customer ID and purchase/subscription status from Apple. We never receive card or payment details.
- Our server checks RevenueCat to confirm paid access.

**g) Technical and server logs**
- Our hosting and infrastructure (Replit, Supabase) may automatically log technical request information such as IP address, time, and requested URL.
- IP addresses are also used briefly in memory to block abusive traffic.
- Our app code does not log photos, image links, or search results.

## 4. Information stored only on the user's phone
- **History:** the latest 50 scans, including a small photo copy, barcode number, product name and a snapshot of the results. This is not uploaded to us. Users can delete it in the History tab.
- The device credential (in the iPhone's secure storage) and the photo-sharing consent choice

## 5. Third-party services (link to each one's privacy policy)
| Service | What it receives | Why |
|---|---|---|
| Supabase | Hashed device credential, customer ID, scan usage records, temporary photos | Database and temporary photo storage |
| SearchApi (searchapi.io) | Photo link, product search text, market | Product identification and price search |
| Google (Lens / Search) | Photo and search text, through SearchApi | Product identification and listings |
| Barcode Lookup (barcodelookup.com) | Barcode number | Identify the product |
| RevenueCat | Anonymous customer ID, purchase status | Subscription management |
| Apple | Purchases, App Store review prompt | Payments and ratings |
| Replit | Hosts our server, technical logs | Hosting |

These services handle data under their own policies and retention periods, which we do not control. Deleting data in our app does not remove copies those providers have already received.

Store links in results open third-party websites that have their own privacy policies.

## 6. Data retention
- **Photos:** deleted right after processing, normally within minutes
- **Barcode product names:** up to 24 hours
- **Customer record:** kept until the user deletes it
- **On-device History:** kept until the user deletes it, or the app is removed
- **After deletion:** to stop people resetting the free trial by deleting their data, we keep only the hashed device credential, the number of free scans already used, and deletion timestamps while the free-trial program runs. These records cannot be used to scan and are never used for marketing. If the user opens the app again, a new customer record is created, and the free scans already used still count.

## 7. User choices and rights
- **Delete data:** Settings → **Delete user information**. This clears local History and requests deletion of the server customer record and the RevenueCat profile. It normally completes within 10 minutes, but can take longer during provider outages.
- Deleting data does **not** cancel an Apple subscription. Users must cancel in Apple settings (Settings → Manage Apple subscription in the app).
- **Turn off photo sharing:** Settings → Photo & Shopping Privacy → Stop sharing photos
- **Camera permission:** can be turned off in iPhone Settings
- To contact us with questions or requests: sellerscanpro@gmail.com
- Include standard rights language where it applies (access, deletion, correction, objection; California/CCPA and EU/UK GDPR if you serve those users). Say clearly that we do not sell or "share" personal information for advertising.

## 8. Prices and accuracy (good to include, or put in Terms)
Prices come from search results. They are not verified live checkout prices, may be outdated, and exclude shipping and tax. Listing a store does not mean it is endorsed or authorized.

## 9. Children
The app is not directed at children under 13 (or 16 where required), and we do not knowingly collect children's information.

## 10. Security
Device credentials are stored hashed. Photos are stored privately and only through short-lived links. All connections use HTTPS. No system is 100% secure.

## 11. Changes
We may update this policy. The "Effective date" at the top shows the latest version.

---

### Note for the website AI
Keep the facts above exact, especially "no account or sign-in", the 2-minute photo links, deletion after processing, the 24-hour barcode cache, and what is kept after deletion. Do not claim the app has features it doesn't have, such as location use, email sign-up, or analytics. Do not say the app is "fully anonymous" in a way that denies the IP and technical logs described in section 3g. Have a lawyer review it if possible.
