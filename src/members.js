import { Member } from './domain.js';
import { ConflictError, ValidationError } from './errors.js';

export class MemberService {
  #store;

  constructor(store) {
    this.#store = store;
  }

  register(input) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (name.length < 2 || name.length > 60) {
      throw new ValidationError('Імʼя має містити від 2 до 60 символів');
    }
    const phone = typeof input.phone === 'string' ? input.phone.replace(/[\s()-]/g, '') : '';
    if (!/^\+380\d{9}$/.test(phone)) {
      throw new ValidationError('Телефон має бути у форматі +380XXXXXXXXX');
    }
    if (this.#store.findMemberByPhone(phone)) {
      throw new ConflictError('Клієнт із таким телефоном уже є');
    }
    return this.#store.addMember(new Member({ name, phone }));
  }
}
