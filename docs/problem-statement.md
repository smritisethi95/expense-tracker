# PaisaLens: Problem Statement

## Problem

People in India receive transaction alerts by email from several banks for UPI, NEFT, IMPS, and card payments. Spending is scattered across accounts, and manual tracking often fails.

## Who

A salaried person with two or three bank accounts who makes heavy use of UPI and wants a clear view of spending across accounts.

## Why current options fall short

- Assumption: Manually tracking transactions from several banks takes enough effort that the person may not keep it up.
- Assumption: Existing options may not make it easy to understand how an email became a transaction record or why a category was chosen.
- Assumption: Users hesitate to give a third-party server access to their bank emails.

## Our angle

PaisaLens tracks spending on-device with explainable rules. “Why this?” shows the email text behind each field and the rule behind each category. Corrections become rules. Email never leaves the phone.

## Success measures

- Parser field accuracy on a holdout set meets the targets in docs/evals.md.
- Time from install to first insight in demo mode: under 60 seconds.
- In demo mode, a user can create a monthly category budget and see its progress.

## Non-goals

Bank SMS, investments, multi-user support, and any server.
