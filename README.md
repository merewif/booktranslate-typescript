# BookTranslate.ai for Node.js

Node.js 20+ with ES modules

```sh
npm install booktranslate-sdk
```

[Create a read-only key](https://www.booktranslate.ai/profile/api), assign a book and set `BT_API_KEY` on your server. Keep it out of browser code and source control. This example lists assigned projects without spending credits.

```ts
import { BookTranslate } from 'booktranslate-sdk';

const apiKey = process.env.BT_API_KEY;
if (!apiKey) throw new Error('Missing API key');
const client = new BookTranslate({apiKey});
const books = await client.listProjects();

for (const book of books) {
  console.log(book.id, book.state_description, book.action_required);
}
```

[Publisher guide and API reference](https://www.booktranslate.ai/developers/docs)

## Working with a book

The SDK supports uploading a manuscript, requesting a quote, ordering a translation, checking progress, reading analysis and glossary entries, managing runs and downloading completed translations. Review the quote before purchasing. Only grant the permissions your application needs.

[API reference](https://www.booktranslate.ai/developers/docs) · [OpenAPI](https://www.booktranslate.ai/developers/openapi.json)

## License

The client is MIT licensed. The hosted service requires a BookTranslate.ai account and is subject to the [API terms](https://www.booktranslate.ai/terms#api-credits).

## Reviewed glossary and automatic start

To adopt reviewed terms and start immediately after preparation, set `review_glossary` and `auto_start` to true before requesting a quote. See [automatic start with reviewed terminology](https://www.booktranslate.ai/developers/docs#automatic-start-with-reviewed-terminology).
