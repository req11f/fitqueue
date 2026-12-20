import { Member } from './domain.js';
import { ConflictError, ValidationError } from './errors.js';
import { LIMITS } from './rules.js';
import { cleanText, normalizePhone } from './validate.js';

export class MemberService {
  #store;

  constructor(store) {
    this.#store = store;
  }

  register(input) {
    const name = cleanText(input.name);
    if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
      throw new ValidationError(
        `Імʼя має містити від ${LIMITS.nameMin} до ${LIMITS.nameMax} символів`,
      );
    }
    const phone = normalizePhone(input.phone);
    if (this.#store.findMemberByPhone(phone)) {
      throw new ConflictError('Клієнт із таким телефоном уже є');
    }
    return this.#store.addMember(new Member({ name, phone }));
  }
}
