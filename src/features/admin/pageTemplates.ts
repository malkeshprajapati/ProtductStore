/**
 * Outlines to start a page from. What only the owner knows is in [brackets], and a page cannot be
 * shown until those are gone.
 */
export const PAGE_TEMPLATES: Record<string, { title: string; body: string }> = {
  about: {
    title: 'About us',
    body: `[Who you are, and what you sell.]

## Our story
[How and why the store began.]

## What matters to us
- [First thing]
- [Second thing]`,
  },
  contact: {
    title: 'Contact',
    body: `We are happy to help with orders, returns and questions.

- **Email:** [your email address]
- **Phone:** [your phone number]
- **Hours:** [the days and times you answer]

Please have your order number ready. It is in [My orders](/orders).`,
  },
  returns: {
    title: 'Returns and refunds',
    body: `## How long you have
You can ask to return an order within [number] days of receiving it.

## What can be returned
[The condition items must be in, and anything that cannot be returned.]

## How to return
- Open the order in [My orders](/orders) and choose **Return items**.
- Wait for us to approve it.
- [Where and how to send the items, and who pays for it.]

## Your refund
[How the money is returned, and how long it takes.]`,
  },
  delivery: {
    title: 'Delivery',
    body: `Delivery prices and times for your country are shown on every product and at the checkout.

## Sending your order
[How soon orders are sent, and by whom.]

## Problems with a delivery
[What to do if an order is late, damaged or missing.]`,
  },
  privacy: {
    title: 'Privacy',
    body: `[Have this page checked by someone who knows the law in the countries you sell to.]

## What we keep
- Your name, email address and phone number
- Your delivery addresses and orders
- Your cart, wishlist, country and language

## Why we keep it
[Why you need each of these.]

## Who else sees it
[The companies you share it with, such as couriers and your hosting providers.]

## Your choices
[How people can see, correct or delete what you hold about them.]`,
  },
  terms: {
    title: 'Terms and conditions',
    body: `[Have this page checked by someone who knows the law in the countries you sell to.]

## Who we are
[The legal name and address of your business.]

## Orders and prices
[When an order becomes binding, and what happens if a price was wrong.]

## Responsibility
[What you are and are not responsible for.]`,
  },
  faq: {
    title: 'Questions and answers',
    body: `## How do I follow my order?
Open [My orders](/orders) to see how far it is.

## Can I cancel an order?
Yes, until it has been packed. Open the order and choose **Cancel order**.

## [Another question]
[Its answer]`,
  },
}
