# Mariama Sanyang · Portfolio studio

Run `npm start` from this folder using Node.js 20 or newer. There are no third-party runtime dependencies. Open the [portfolio](http://127.0.0.1:4173/) or the [private dashboard](http://127.0.0.1:4173/admin) using the exact address shown by the server. To change the port run `PORT=4174 npm start`. Use `npm run dev` for development.

## First login

The first person to open the local dashboard can set the owner password. Do this on a trusted machine before sharing access. Use a unique password with at least 12 characters and keep it in your password manager. There is one owner account. Sign out after editing on a shared machine. Sessions end after eight hours or a server restart.

## My profile

Open **My profile** in the sidebar. On a phone, open the menu first.

- Under **Biography**, edit the short homepage introduction and the bio shared by the homepage and About page. **More about you** adds paragraphs to About only. Leave a blank line between paragraphs.
- **Choose image** replaces both public portraits and the studio avatar when you publish. Upload a centred portrait (JPG, PNG or WebP up to 3 MB) and enter an image description. **Restore originals** brings back the original pair of portraits when published. The original images remain in the website assets.
- **Work experience** lists roles in their public order. **Add role** inserts a role at the top. Enter the organisation, job title and optional dates. Use the arrows to reorder roles or the bin to remove one. Removing all roles hides the experience section. This list is independent of portfolio projects.
- Use **Preview** and switch between **About page** and **Homepage** to check both crops and the text. **Save draft** saves all profile fields privately. **Publish changes** updates both pages together. Reopen **My profile** to continue a draft or **Discard edits** to return to the published version.

## Managing the portfolio

**Overview** shows your projects, films and articles together. Select a count to filter by published, draft or featured work. A gold star marks a project currently featured on the homepage. The **Drafts** section also includes unpublished edits to live pages. On mobile, use the menu at the top left to switch sections.

Search by title, category, author, role or organisation. Select a title to edit it. The **…** menu opens the public page for a published entry and lets you change the order within its content type. Clear filters and search first to see the ordering controls.

1. Choose **Create → Add project** or edit an existing entry. Give it a name, short summary, category and description. Add the role, organisation, dates, extended details or an HTTPS project link as needed.
2. Choose **Create → Add documentary** for each video. Enter its title and Google Drive file link. Optionally include a description, role and year. Keep any resource key in the link. Use a video file rather than a folder. Confirm that each video is cleared for public viewing and plays while signed out of Drive. The website checks the URL format only.
3. Add an optional landscape cover (JPG, PNG or WebP up to 3 MB) with descriptive alternative text. Publish only approved photos, with private metadata removed. Uploaded files are served as provided.
4. **Preview** shows the public layout privately. **Save draft** keeps any previously published version visible. A title is enough to start a draft. **Publish** updates the running website immediately.
5. Use **… → Move up** or **Move down** to change the public order. The **Selected work** checkbox controls homepage placement. The **Community documentaries** project is the permanent collection page. Edit its heading or cover under Projects, and manage individual films under Documentaries.
6. **Unpublish** moves an entry back to drafts. **Delete draft** removes that record. **Discard edits** removes only the draft version of a published item. Unused images stay on private storage for recovery.

## Insights & Publications

Open **Create → Write article** in the dashboard. The same owner account handles writing, projects and films.

- Choose **Insight** for a piece written on the site. Enter a title, then write or paste the article text. Select text and use Heading, Bold, Italic, Quote, List or Link. These buttons add simple formatting marks. Use **Preview** to see the finished page.
- Choose **Publication** to list a report or piece hosted elsewhere. A title, summary and original HTTPS link are sufficient. You can also publish the full text.
- The byline defaults to Mariama Sanyang. The optional summary appears in the index and at the start of the article. With no summary, the index displays an excerpt from the opening. Optionally upload a cover and describe it for screen readers.
- Set an earlier publication date for past work or leave it blank to use the UTC publication date. **Publish** takes effect immediately. Use **Save draft** for unfinished pieces. Drafts are saved manually.
- New articles are added at the top of the list. Use the **…** menu to adjust their public order. **View on site** opens the published page. Article addresses start with `/insights/` and stay the same when the title changes. The public listing shows only published pieces and falls back to the LinkedIn introduction while empty.
- **Unpublish** removes the article from the public listing, individual page and sitemap while retaining the draft. Rebuild a static export after making any changes.

## Hosting and backups

- The dashboard requires a single running Node process and a persistent writable directory. A static host can serve a snapshot of the portfolio but cannot run the dashboard.
- The service listens on 127.0.0.1. For hosting, use an HTTPS reverse proxy on the same machine. Preserve the original Host and Origin headers, forward the entire site, disable proxy caching for admin and media requests and allow 5 MB request bodies. Set `SITE_ORIGIN` to the exact external HTTPS origin without a trailing slash. Use `ADMIN_PASSWORD` from a secret manager for a hosted setup, or provision the password locally first. Remote initial setup is blocked. A configured environment password overrides the local one. Restart after changing it.
- Set `DATA_DIR` to a persistent private folder outside the publicly served directories. The default is `.data/`. Back it up securely, including library.json, media/ and owner.json if present. Restore with the server stopped. Do not serve this directory directly. The source archive excludes all credentials, saved edits and uploads.
- Initial entries come from `src/content.js` until the first saved change. Subsequent editing uses the library on disk. Existing libraries pick up the original biography, portraits and experience automatically until the owner saves changes. The profile and content collections share the same backup and revision counter.
- `npm test` checks the static build, draft and publishing behaviour, links, images and persistence. `npm run build` exports only published content to `dist/`. Rebuild and create a fresh archive if using a static export after any changes. The Node server renders public pages directly and needs no manual build.
- Page layouts are in `src/pages.js` and `src/components.js`. Shared site assets and font licences live under `public/`. Dashboard code lives in `admin/`, `server.js`, and the library and authentication modules in `src/`.

## Before launch

Have Mariama review the first-person copy and AI-assisted homepage cutout. The About photo is her existing portrait. The generated river scene is illustrative and can be replaced with an approved documentary cover. The contact form prepares an email draft and does not send or store messages on the server. The original contact backend and analytics are not connected.
