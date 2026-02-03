/**
 * 퇴직금 예상 계산기 - Validation Module
 * 입력값 검증 유틸리티
 */

const Validation = {
    /**
     * 최소 월급여 (100만원 = 만원 단위로 100)
     */
    MIN_MONTHLY_SALARY: 100,

    /**
     * 입사일 검증
     * @param {string} dateString - YYYY-MM-DD 형식의 날짜 문자열
     * @returns {{ valid: boolean, error: string }}
     */
    validateStartDate(dateString) {
        if (!dateString) {
            return {
                valid: false,
                error: '입사일을 선택해주세요'
            };
        }

        const date = Formatter.parseDate(dateString);
        if (!date) {
            return {
                valid: false,
                error: '올바른 날짜 형식이 아닙니다'
            };
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (date > today) {
            return {
                valid: false,
                error: '입사일은 오늘 이전이어야 합니다'
            };
        }

        return { valid: true, error: '' };
    },

    /**
     * 퇴사예정일 검증
     * @param {string} endDateString - YYYY-MM-DD 형식의 날짜 문자열
     * @param {string} startDateString - 입사일 문자열 (비교용)
     * @returns {{ valid: boolean, error: string }}
     */
    validateEndDate(endDateString, startDateString) {
        if (!endDateString) {
            return {
                valid: false,
                error: '퇴사예정일을 선택해주세요'
            };
        }

        const endDate = Formatter.parseDate(endDateString);
        if (!endDate) {
            return {
                valid: false,
                error: '올바른 날짜 형식이 아닙니다'
            };
        }

        if (startDateString) {
            const startDate = Formatter.parseDate(startDateString);
            if (startDate && endDate <= startDate) {
                return {
                    valid: false,
                    error: '퇴사예정일은 입사일 이후여야 합니다'
                };
            }
        }

        return { valid: true, error: '' };
    },

    /**
     * 월 급여 검증 (만원 단위 입력)
     * @param {string|number} value - 급여 값 (만원 단위)
     * @returns {{ valid: boolean, error: string }}
     */
    validateMonthlySalary(value) {
        // 만원 단위 입력값을 숫자로 파싱 (콤마 등 제거)
        const salaryManWon = Formatter.parseCurrency(value);

        if (value === '' || value === null || value === undefined) {
            return {
                valid: false,
                error: '월 급여를 입력해주세요'
            };
        }

        if (isNaN(salaryManWon) || salaryManWon <= 0) {
            return {
                valid: false,
                error: '올바른 금액을 입력해주세요'
            };
        }

        if (salaryManWon < this.MIN_MONTHLY_SALARY) {
            return {
                valid: false,
                error: '월 급여는 100만원 이상이어야 합니다'
            };
        }

        return { valid: true, error: '' };
    },

    /**
     * 선택적 금액 입력 검증 (상여금, 수당)
     * @param {string|number} value - 금액 값
     * @returns {{ valid: boolean, error: string }}
     */
    validateOptionalAmount(value) {
        if (value === '' || value === null || value === undefined) {
            return { valid: true, error: '' }; // 선택 필드이므로 빈 값 허용
        }

        const amount = Formatter.parseCurrency(value);

        if (isNaN(amount)) {
            return {
                valid: false,
                error: '올바른 금액을 입력해주세요'
            };
        }

        if (amount < 0) {
            return {
                valid: false,
                error: '금액은 0 이상이어야 합니다'
            };
        }

        return { valid: true, error: '' };
    },

    /**
     * 전체 폼 검증
     * @param {Object} formData - 폼 데이터
     * @returns {{ valid: boolean, errors: Object }}
     */
    validateForm(formData) {
        const errors = {};
        let valid = true;

        // 입사일 검증
        const startDateResult = this.validateStartDate(formData.startDate);
        if (!startDateResult.valid) {
            errors.startDate = startDateResult.error;
            valid = false;
        }

        // 퇴사예정일 검증
        const endDateResult = this.validateEndDate(
            formData.endDate,
            formData.startDate
        );
        if (!endDateResult.valid) {
            errors.endDate = endDateResult.error;
            valid = false;
        }

        // 월 급여 검증
        const salaryResult = this.validateMonthlySalary(formData.monthlySalary);
        if (!salaryResult.valid) {
            errors.monthlySalary = salaryResult.error;
            valid = false;
        }

        // 선택적 필드 검증
        if (formData.annualBonus !== undefined) {
            const bonusResult = this.validateOptionalAmount(formData.annualBonus);
            if (!bonusResult.valid) {
                errors.annualBonus = bonusResult.error;
                valid = false;
            }
        }

        if (formData.monthlyAllowance !== undefined) {
            const allowanceResult = this.validateOptionalAmount(
                formData.monthlyAllowance
            );
            if (!allowanceResult.valid) {
                errors.monthlyAllowance = allowanceResult.error;
                valid = false;
            }
        }

        return { valid, errors };
    }
};

// 전역 객체로 노출
window.Validation = Validation;
